process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « TOUT FAIRE » — l'app RENDUE, offre par offre (24 déc. 2026 ; matrice : docs/passation/2026-12-24-tout-faire.md)
//  Julien : « tout doit être contrôlable depuis le téléphone et l'ordinateur… pour chaque abonnement ». Données inventées, vrai `dist/`.
//  Le faux serveur de `mode=abonnement` rend la VRAIE règle (`droitsDuPlan(plan, site)`).
//    T1 9,99 € Vinted : Réglages → Aide (réduite) : écrire au support, signaler ; ni « Tout va bien ? » ni dépannage ;
//    T2 9,99 € Vinted : le parrainage s'ouvre (aucune île) ;
//    T3 9,99 € Vinted, sans extension dans ce navigateur (le téléphone) : page Extension, « Tout arrêter » ; son toucher le pose ;
//    T4 9,99 € eBay : « eBay › Automatismes » ⇒ l'île « Passer à 19,99 € », la page n'est pas montée ; le parrainage s'ouvre.
//  `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>` (captures).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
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
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 400) : '')); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const R = await import('file://' + path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js'));
  const reponse = (plan, site) => ({ ok: true, proprietaire: false, acces: true, actif: true, statut: 'active', plan, plateformeSolo: site ? { id: site } : null, droits: R.droitsDuPlan(plan, site) });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const aller = (pg, q) => pg.evaluate((d) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: d })), q);
  const photo = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const suf = `${W}-${theme}`;
      // ── 9,99 € Vinted ──
      {
        const b = J.base(); b.abonnement = reponse('extension', 'vinted');
        const o = await P.ouvrir(nav, { W, sombre, dsf: 2, b, url: '/?tab=settings', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
        const pg = o.pg;
        try {
          // La catégorie « Aide » (sa tuile `data-pm-cat`), puis la sous-page « Obtenir de l'aide » (`data-sous-ouvrir`).
          await pg.waitForSelector('[data-pm-cat="aide"]', { timeout: 30000 }).catch(() => {});
          await attendre(600);
          await pg.evaluate(() => { const t = document.querySelector('[data-pm-cat="aide"]'); const b = t && t.closest('button,[role="button"],a,li'); (b || t).click(); });
          await attendre(1200);
          await photo(pg, `aide-cat-999v-${suf}`);
          await pg.evaluate(() => { const b = document.querySelector('[data-sous-ouvrir="obtenir-aide"]'); if (b) b.click(); });
          const vu = await pg.waitForSelector('[data-reglage-support]', { timeout: 15000 }).then(() => true).catch(() => false);
          await attendre(900);
          const t1 = await pg.evaluate(() => ({ support: !!document.querySelector('[data-reglage-support]'), signaler: !!document.querySelector('[data-reglage-signaler]'),
            toutvabien: !!document.querySelector('[data-reglage-toutvabien]'), depannage: !!document.querySelector('[data-reglage-depannage]'), ile: document.querySelectorAll('[data-ile-offre-app]').length }));
          dit(vu && t1.support && t1.signaler && !t1.toutvabien && !t1.depannage, `T1 ${suf} 9,99 € Vinted : Aide réduite — support et signaler, ni « Tout va bien ? » ni dépannage`, JSON.stringify(t1));
          await photo(pg, `aide-999v-${suf}`);
          await aller(pg, '?tab=parrainage');
          await attendre(2500);
          const t2 = await pg.evaluate(() => ({ ferme: !!document.querySelector('[data-offre-app-ferme]'), iles: document.querySelectorAll('[data-ile-offre-app]').length, parrain: !!document.querySelector('[data-ecran-parrainage],[data-parrainage],[data-parr]') }));
          dit(!t2.ferme && t2.iles === 0, `T2 ${suf} 9,99 € Vinted : le parrainage s’ouvre (ni carte fermée ni île)`, JSON.stringify(t2));
          await photo(pg, `parrainage-999v-${suf}`);
          await aller(pg, '?tab=extension');
          const t3vu = await pg.waitForSelector('[data-ext-arret-distance]', { timeout: 20000 }).then(() => true).catch(() => false);
          await attendre(700);
          await photo(pg, `extension-arret-999v-${suf}`);
          await pg.click('[data-ext-arret-distance]').catch(() => {});
          await attendre(700);
          const t3 = await pg.evaluate(() => ({ demande: (document.querySelector('[data-ext-groupe="arret-distance"]') || {}).getAttribute ? document.querySelector('[data-ext-groupe="arret-distance"]').getAttribute('data-ext-arret-demande') : null,
            pose: (() => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/vinted_discretion/.test(k)) { const v = JSON.parse(localStorage.getItem(k)); const x = v && (v.tout || (v.v && v.v.tout) || (v.data && v.data.tout)); if (x) return x.on === true; } } } catch (_) {} return null; })() }));
          dit(t3vu && (t3.demande === '1' || t3.pose === true), `T3 ${suf} 9,99 € Vinted, sans extension ici : « Tout arrêter » montré, son toucher le pose`, JSON.stringify(t3));
          await photo(pg, `extension-arret-fait-999v-${suf}`);
        } catch (e) { dit(false, `${suf} 9,99 € Vinted sans exception`, e && e.message); }
        if (o.erreurs && o.erreurs.length) dit(false, `${suf} 9,99 € Vinted : aucune erreur de page`, o.erreurs.join(' | '));
        await pg.context().close().catch(() => {});
      }
      // ── 9,99 € eBay ──
      {
        const b = J.base(); b.abonnement = reponse('extension', 'ebay');
        const o = await P.ouvrir(nav, { W, sombre, dsf: 2, b, url: '/?tab=annonces', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
        const pg = o.pg;
        try {
          await pg.waitForSelector('[data-vrm-app-shell],.vrm-app-shell,main', { timeout: 30000 }).catch(() => {});
          await attendre(6000);
          await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-automatismes')));
          // La file unique des îles : une île « Mis à jour » peut passer avant (20 s).
          const ile = await pg.waitForSelector('[data-ile-offre-app]', { timeout: 20000 }).then(() => true).catch(() => false);
          await attendre(600);
          const t4 = await pg.evaluate(() => ({ page: !!document.querySelector('[data-ebay-automatismes]'), iles: document.querySelectorAll('[data-ile-offre-app]').length, ecran: (document.querySelector('[data-ile-offre-app]') || { getAttribute: () => '' }).getAttribute('data-ile-offre-ecran') }));
          dit(ile && !t4.page && t4.iles === 1 && t4.ecran === 'ebay-automatismes', `T4 ${suf} 9,99 € eBay : eBay › Automatismes ⇒ l’île, la page n’est pas montée`, JSON.stringify(t4));
          await photo(pg, `ebay-auto-ile-999e-${suf}`);
          await aller(pg, '?tab=parrainage');
          await attendre(2500);
          const t5 = await pg.evaluate(() => ({ ferme: !!document.querySelector('[data-offre-app-ferme]') }));
          dit(!t5.ferme, `T5 ${suf} 9,99 € eBay : le parrainage s’ouvre`, JSON.stringify(t5));
        } catch (e) { dit(false, `${suf} 9,99 € eBay sans exception`, e && e.message); }
        if (o.erreurs && o.erreurs.length) dit(false, `${suf} 9,99 € eBay : aucune erreur de page`, o.erreurs.join(' | '));
        await pg.context().close().catch(() => {});
      }
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ tout-faire : ${ko} en échec, ${ok} vert(s).` : `\n✅ tout-faire : ${ok} verts.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
