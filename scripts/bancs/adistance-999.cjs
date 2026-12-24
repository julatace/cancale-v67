process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  « À DISTANCE » À 9,99 € VINTED — l'app RENDUE (24 déc. 2026 ; règle : api/_lib/plan-regle.js `ECRANS_APP_EXTENSION`)
//  Julien, après explication : « Ah oui, bien sûr, ouais, on fait ça, hein. » — piloter depuis le téléphone l'extension restée
//  allumée sur l'ordinateur, avec les mêmes garde-fous. Réglage « comme Julien » (données INVENTÉES), vrai `dist/`, la réponse
//  d'abonnement = la VRAIE règle (`droitsDuPlan('extension', 'vinted')`), un ordinateur allumé inventé (sa ligne `presence_*`).
//  La base refuse l'écriture directe d'une commande (403, comme la vraie base à 9,99 €) ; la route des lignes de geste
//  (`/api/compte?mode=lignes-geste`) est INTERCEPTÉE : le geste qui part y est lu.
//    A1 l'accueil 9,99 € : la carte porte l'entrée « Piloter l'extension à distance » ;
//    A2 son toucher ouvre « À distance » RÉDUIT : Tout mettre en pause, l'ordinateur, la file, les comptes Vinted ; ni « Mes comptes »
//       (écran fermé), ni Mode ordinateur allumé, ni Kops / VTools, ni réglages des comptes ;
//    A3 un compte : Messages et Annonces seulement (jamais Ventes), aucun réglage ;
//    A4 une conversation, une réponse tapée, UN toucher : la commande `repondre` part par la route des lignes de geste ;
//    A5 un autre écran (Ventes, Mes comptes) demandé : il ne s'ouvre pas, UNE île « Passer à 19,99 € » ;
//    A6 Gratuit : « À distance » ne montre aucun compte (la liste réduite est celle de 9,99 € seul).
//  `LARGEURS=390` (défaut), `THEMES=clair` (défaut), `SHOTS=<dossier>` (captures, à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390').split(',').map(Number).filter(Boolean);
const THEMES = String(process.env.THEMES || 'clair').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 400) : '')); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const R = await import('file://' + path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js'));
  const reponse = (plan, site) => ({ ok: true, proprietaire: false, acces: true, actif: true, statut: plan === 'gratuit' ? '' : 'active', plan, plateformeSolo: site ? { id: site } : null, droits: R.droitsDuPlan(plan, site) });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const aller = (pg, q) => pg.evaluate((d) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: d })), q);
  // Un ordinateur allumé, inventé : l'extension à jour, le 1er compte Vinted de la base dans son onglet.
  const avecOrdinateur = (b) => {
    const a = b.accounts[0];
    b.rows.push({ id: 'presence_0a1b2c3d4e5f6a7b', data: { atMs: Date.now() - 15000, ver: '5.799.0', appareil: { nav: 'chrome', systeme: 'mac', paquet: 'chromium' }, comptes: [{ site: 'vinted', id: String(a.vinted_user_id), nom: String(a.login || '') }], pt: { on: false } } });
    // Le fil de la 1re conversation de sa boîte, inventé, à la forme réelle (messages, offre en attente), s'il manque.
    const u = String(a.vinted_user_id);
    const boite = b.rows.find((r) => r.id === `harvest_${u}_inbox`);
    const cv = boite && boite.data && boite.data.payload && Array.isArray(boite.data.payload.conversations) ? boite.data.payload.conversations[0] : null;
    if (cv && !b.rows.some((r) => r.id === `harvest_${u}_conv_${cv.id}`)) {
      const t = Math.floor(Date.now() / 1000) - 600;
      b.rows.push({ id: `harvest_${u}_conv_${cv.id}`, data: { capturedAt: new Date(Date.now() - 60000).toISOString(), payload: { conversation: { id: cv.id, allow_reply: true,
        opposite_user: { id: 900001, login: (cv.opposite_user && cv.opposite_user.login) || 'acheteur_exemple' }, transaction: { id: 4400001, item_id: 7700001 },
        messages: [
          { entity_type: 'message', created_at_ts: t, entity: { id: 1, body: 'Bonjour, elle est toujours disponible ?', user_id: 900001 } },
          { entity_type: 'offer_request_message', created_at_ts: t + 60, entity: { offer_request_id: 3300001, transaction_id: 4400001, price: { amount: '40.0', currency_code: 'EUR' }, status: 10, current: true, user_id: 900001 } },
        ] } } } });
    }
    return u;
  };
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const suf = `${W}-${theme}`;
      const b = J.base(); b.abonnement = reponse('extension', 'vinted');
      const uid = avecOrdinateur(b);
      const o = await P.ouvrir(nav, { W, sombre, dsf: 2, b, url: '/?tab=journee', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      const pg = o.pg;
      // La vraie base à 9,99 € : une commande écrite en direct est REFUSÉE (403) ; l'app passe par la route des lignes de geste.
      const directes = [], parRoute = [];
      await pg.route('**/rest/v1/app_data**', (r) => {
        const q = r.request();
        if (q.method() === 'POST' && /cmd_dist_/.test(q.postData() || '')) { directes.push(q.postData()); return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"new row violates row-level security policy"}' }); }
        return r.fallback();
      });
      await pg.route('**/api/compte?mode=lignes-geste*', (r) => {
        let c = null; try { c = JSON.parse(r.request().postData() || 'null'); } catch (_) {}
        const l = c && Array.isArray(c.lignes) ? c.lignes : [];
        parRoute.push(...l);
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, acceptees: l.map((x) => x.id), refusees: [] }) });
      });
      try {
        const carte = await pg.waitForSelector('[data-offre-app-ferme] [data-offre-app-distance]', { timeout: 30000 }).then(() => true).catch(() => false);
        dit(carte, `A1 ${suf} l'accueil 9,99 € porte l'entrée « Piloter l'extension à distance »`);
        await attendre(600);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `accueil-${suf}.png`) });
        await pg.click('[data-offre-app-distance]').catch(() => {});
        const ecran = await pg.waitForSelector('[data-ecran-adistance][data-ecran-comptes="distance"]', { timeout: 20000 }).then(() => true).catch(() => false);
        await pg.waitForSelector('[data-adist-compte-agir]', { timeout: 15000 }).catch(() => {});
        await pg.waitForSelector('[data-pt-app]', { timeout: 8000 }).catch(() => {});
        await attendre(1200);
        const a2 = await pg.evaluate(() => ({
          carte: !!document.querySelector('[data-offre-app-ferme]'), comptes: document.querySelectorAll('[data-adist-compte-agir]').length,
          file: !!document.querySelector('[data-adist-groupe="file"]'), ordis: !!document.querySelector('[data-adist-groupe="ordis"]'), pause: !!document.querySelector('[data-pt-app]'),
          niveau: (document.querySelector('[data-ecran-adistance]') || { getAttribute: () => '' }).getAttribute('data-adist-ordis'),
          versComptes: !!document.querySelector('[data-adist-vers-comptes]'), serveur: !!document.querySelector('[data-adist-serveur]'),
          kops: !!document.querySelector('[data-kops-comptes],[data-kops-achats],[data-outil-etat]'), reglages: !!document.querySelector('[data-adist-reglages]'),
        }));
        dit(ecran && !a2.carte && a2.comptes >= 1 && a2.file && a2.ordis && a2.pause && a2.niveau === 'allume', `A2 ${suf} « À distance » s'ouvre : l'ordinateur allumé, Tout mettre en pause, la file, ${a2.comptes} compte(s) Vinted`, JSON.stringify(a2));
        dit(!a2.versComptes && !a2.serveur && !a2.kops && !a2.reglages, `A2b ${suf} ni « Mes comptes », ni Mode ordinateur allumé, ni Kops / VTools, ni réglages des comptes`, JSON.stringify(a2));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `adistance-${suf}.png`), fullPage: true });
        await pg.click(`[data-adist-compte-agir="${uid}"]`).catch(() => pg.click('[data-adist-compte-agir]').catch(() => {}));
        await pg.waitForSelector('[data-adist-page-compte] [data-adist-vue]', { timeout: 15000 }).catch(() => {});
        await pg.waitForSelector('[data-adist-conv]', { timeout: 15000 }).catch(() => {});
        await attendre(900);
        const a3 = await pg.evaluate(() => ({ vues: [...document.querySelectorAll('[data-adist-vue]')].map((x) => x.getAttribute('data-adist-vue')), convs: document.querySelectorAll('[data-adist-conv]').length, reglages: !!document.querySelector('[data-adist-reglages]'), note: !!document.querySelector('[data-adist-note]') }));
        dit(a3.vues.join(',') === 'messages,annonces' && a3.convs >= 1 && !a3.reglages, `A3 ${suf} un compte : Messages et Annonces seulement (${a3.convs} conversations), aucun réglage`, JSON.stringify(a3));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `compte-${suf}.png`) });
        await pg.click('[data-adist-conv]').catch(() => {});
        const saisie = await pg.waitForSelector('[data-adist-saisie]', { timeout: 15000 }).then(() => true).catch(() => false);
        if (saisie) await pg.fill('[data-adist-saisie]', 'Bonjour, oui elle est toujours disponible.');
        await attendre(400);
        await pg.click('[data-adist-envoyer]').catch(() => {});
        for (let i = 0; i < 40 && !parRoute.length; i++) await attendre(250);
        await attendre(800);
        const cmd = parRoute.find((l) => l && /^cmd_dist_/.test(String(l.id || '')));
        dit(saisie && directes.length >= 1 && !!cmd && cmd.data && cmd.data.geste === 'repondre' && cmd.data.site === 'vinted' && String(cmd.data.compte) === uid && cmd.data.etat === 'attente',
          `A4 ${suf} répondre, UN toucher : la base refuse l'écriture directe (403), la commande « repondre » part par la route des lignes de geste`, JSON.stringify({ saisie, directes: directes.length, cmd: cmd ? { id: cmd.id, geste: cmd.data && cmd.data.geste, compte: cmd.data && cmd.data.compte } : null }));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `fil-envoye-${suf}.png`) });
        // L'île « Envoyé à ton ordinateur · Annuler » (6 s) passe d'abord : la file des îles est unique (src/natif/ile.js).
        await pg.waitForFunction(() => ![...document.querySelectorAll('.n-ile')].some((x) => /ordinateur/i.test(x.innerText || '')), null, { timeout: 12000 }).catch(() => {});
        await attendre(800);
        for (const t of ['ventes', 'vintedaccounts']) await aller(pg, `?tab=${t}`);
        const ile = await pg.waitForSelector('[data-ile-offre-app]', { timeout: 12000 }).then(() => true).catch(() => false);
        await attendre(700);
        const a5 = await pg.evaluate(() => ({ iles: document.querySelectorAll('[data-ile-offre-app]').length, texte: (document.querySelector('[data-ile-offre-app]') || {}).innerText || '', distance: !!document.querySelector('[data-ecran-adistance][data-ecran-comptes="distance"]'), liste: !!document.querySelector('[data-ecran-comptes="liste"]') }));
        dit(ile && a5.iles === 1 && /19,99/.test(a5.texte) && a5.distance && !a5.liste, `A5 ${suf} Ventes puis « Mes comptes » demandés : aucun ne s'ouvre, UNE île « Passer à 19,99 € »`, JSON.stringify(a5));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `ile-${suf}.png`) });
      } catch (e) { dit(false, `${suf} sans exception`, e && e.message); }
      if (o.erreurs && o.erreurs.length) dit(false, `${suf} aucune erreur de page`, o.erreurs.join(' | '));
      await pg.context().close().catch(() => {});
    }
    // A6 — Gratuit : « À distance » ne montre aucune liste de comptes réduite (la règle « Sans abonnement » ne change pas).
    {
      const b = J.base(); b.abonnement = reponse('gratuit', null); avecOrdinateur(b);
      const o = await P.ouvrir(nav, { W: 390, sombre: false, dsf: 1, b, url: '/?tab=adistance', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390) });
      await o.pg.waitForSelector('[data-ecran-adistance]', { timeout: 30000 }).catch(() => {});
      await attendre(3000);
      const a6 = await o.pg.evaluate(() => ({ ecran: !!document.querySelector('[data-ecran-adistance]'), comptes: document.querySelectorAll('[data-adist-compte-agir]').length, offre: !!document.querySelector('[data-adist-offre]') }));
      dit(a6.ecran && a6.comptes === 0, 'A6 Gratuit : « À distance » sans liste de comptes à piloter (inchangé)', JSON.stringify(a6));
      await o.pg.context().close().catch(() => {});
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ banc adistance-999 : ${ko} rouge(s), ${ok} vert(s).` : `\n✅ banc adistance-999 : ${ok} verts.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc adistance-999 : ' + (e && e.stack)); process.exit(1); });
