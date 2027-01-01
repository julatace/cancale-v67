// ═════════════════════════════════════════════════════════════════════════════
//  BANC (27 déc.) — LE RISQUE ACCEPTÉ (paiement, premier automatisme) ET LA MARQUE INVISIBLE DÉCOUVERTE.
//  À 390 (tactile, sombre) et 1512 : la case du paiement (non cochée, à part) ; la feuille avant le premier automatisme (« Annuler »
//  ⇒ rien d'allumé ; accepté ⇒ allumé, et jamais redemandé) ; l'invitation du « + » une seule fois ; l'exemple marqué PUIS RELU ;
//  « Essayer sur une photo » sur une photo inventée ; « Activer » écrit le réglage ; le réglage retrouvable dans « Mise en ligne ».
//  Vendeur inventé, écritures interceptées. BANC_SORTIE=<dossier> : les captures. BANC_DIST=<dist d'avant> : rouge.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs'), path = require('path'), fs = require('fs');
const SORTIE = process.env.BANC_SORTIE || ''; if (SORTIE) fs.mkdirSync(SORTIE, { recursive: true });
const OFFRE = (n, t, p) => ({ ouvert: true, texte: `${t} par mois`, montant: n, devise: 'eur', prix: { montant: n, devise: 'eur', intervalle: 'month', texte: `${t} / mois` }, plan: p });
const SANS = { ok: true, acces: true, configure: true, mentionsCompletes: true, prixConforme: true, obligatoire: true, plan: 'gratuit', actif: false, statut: null, essaiDispo: false, offres: { extension: OFFRE(9.99, '9,99 €', 'extension'), pro: OFFRE(19.99, '19,99 €', 'pro') } };
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur(); const J = B.journal('risques-filigrane');
  for (const vue of (process.env.VUES || 'tel-sombre,ordi-sombre').split(',')) {
    const cap = (pg, n) => (SORTIE ? pg.screenshot({ path: path.join(SORTIE, `${n}-${vue}.png`) }).catch(() => {}) : null);
    const page = async (abo) => { const o = await B.ouvrir(nav, vue, B.fabriquer()); const serveur = { accepte: false, posts: [] };
      await o.pg.route('**/api/compte?mode=abonnement*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) }));
      await o.pg.route('**/api/compte?mode=risques*', (r) => { if (r.request().method() === 'POST') { const c = JSON.parse(r.request().postData() || '{}'); serveur.posts.push(c); serveur.accepte = c.accepte === true; } return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, version: serveur.version || '2026-12-27.1', accepte: serveur.accepte }) }); });
      return { ...o, serveur }; };
    try { // ── A · le paiement
      const { pg, ctx } = await page(SANS);
      await pg.goto(`${ICI}/?tab=settings&vue=abonnement`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('[data-forfait-choisir="pro"], [data-case-risques]', { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(2500);
      if (!(await pg.locator('[data-case-risques]').count())) { await pg.locator('[data-forfait-choisir="pro"]').first().click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(900); }
      const c = pg.locator('[data-case-risques]').first(), vu = await c.count();
      J.dit(vue, 'paiement : la case du risque est là, non cochée, à part de celle des CGV', vu && !(await c.locator('input').isChecked()) && (await pg.locator('[data-case-cgv] [data-case-risques]').count()) === 0);
      if (vu) { await c.scrollIntoViewIfNeeded(); const h = await c.evaluate((e) => e.getBoundingClientRect().height); J.dit(vue, 'paiement : cible d’au moins 44 px', h >= 44, h); await cap(pg, 'paiement');
        await pg.locator('[data-case-cgv] input').first().check(); await pg.locator('[data-case-acces-immediat] input').first().check(); const avant = await pg.locator('[data-sabonner]').first().isDisabled(); await c.locator('input').check(); const apres = await pg.locator('[data-sabonner]').first().isDisabled();
        J.dit(vue, 'paiement : « S’abonner » grisé sans elle, ouvert avec les trois', avant && !apres, JSON.stringify({ avant, apres })); }
      await ctx.close().catch(() => {});
    } catch (e) { J.dit(vue, 'A a levé', false, e && e.message); }
    try { // ── B · le premier automatisme
      const { pg, ctx, serveur } = await page({ ok: true, acces: true, statut: 'active', configure: true, plan: 'pro', actif: true });
      await B.demarrer(pg, ICI, 'automatisations'); await pg.waitForSelector('[data-auto-switch="offres"]', { timeout: 20000 }).catch(() => {});
      const lireO = () => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_offres_auto') || 'false'); } catch (_) { return null; } });
      const allumer = async () => { await pg.locator('[data-auto-cle="offres"] .n-rangee-titre').first().click(); await pg.waitForSelector('[data-auto-allumer="offres"]', { timeout: 8000 }); await pg.locator('[data-auto-allumer="offres"]').click(); await pg.waitForTimeout(1200); };
      await allumer(); const f1 = await pg.locator('[data-risques-feuille]').count(); await cap(pg, 'automatisme');
      const eteint = await pg.locator('[data-risques-oui]').first().evaluate((e) => e.disabled || e.getAttribute('aria-disabled') === 'true').catch(() => null);
      J.dit(vue, 'automatisme : la feuille s’ouvre, « Accepter » attend la case', f1 > 0 && eteint === true, JSON.stringify({ f1, eteint }));
      await pg.locator('[data-risques-non]').first().click().catch(() => {}); await pg.waitForTimeout(700);
      J.dit(vue, 'automatisme : « Annuler » ⇒ rien d’allumé, rien envoyé', (await lireO()) !== true && serveur.posts.length === 0);
      await pg.locator('[data-auto-allumer="offres"]').click(); await pg.waitForTimeout(900); await pg.locator('[data-risques-feuille] [data-case-risques] input').check(); await pg.locator('[data-risques-oui]').click(); await pg.waitForTimeout(1500);
      J.dit(vue, 'automatisme : accepté ⇒ preuve envoyée PUIS allumé', serveur.posts.length === 1 && serveur.posts[0].accepte === true && serveur.posts[0].ou === 'automatisme-app' && (await lireO()) === true, JSON.stringify(serveur.posts));
      await ctx.close().catch(() => {});
    } catch (e) { J.dit(vue, 'B a levé', false, e && e.message); }
    try { // ── C · la marque invisible
      const { pg, ctx, J: L } = await page({ ok: true, acces: true, statut: 'active', configure: true, plan: 'pro', actif: true });
      await B.demarrer(pg, ICI, 'annonces'); const ouvrir = async () => { await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:preparer-photos', { detail: {} }))); await B.unePhoto(pg); await pg.waitForSelector('[data-ea-marquer]', { state: 'attached', timeout: 20000 }); await pg.waitForTimeout(900); };
      await ouvrir(); J.dit(vue, 'photos : l’invitation est là la première fois', (await pg.locator('[data-dcv-invite="prepa"]').count()) === 1); await pg.locator('[data-dcv-invite="prepa"]').scrollIntoViewIfNeeded().catch(() => {}); await cap(pg, 'invite');
      await pg.locator('[data-dcv-voir]').click(); await pg.waitForSelector('[data-dcv-etat="lue"]', { timeout: 30000 }).catch(() => {});
      const ex = await pg.evaluate(() => { const d = document.querySelector('[data-dcv]'); return { etat: d && d.getAttribute('data-dcv-etat'), vues: d ? [...d.querySelectorAll('[data-dcv-vue] img')].length : 0, etapes: d ? d.querySelectorAll('[data-dcv-etape]').length : 0, limites: !!(d && d.querySelector('[data-dcv-limites]')) }; });
      J.dit(vue, 'découverte : trois étapes, avant / après / marque grossie, exemple marqué puis RELU, limites dites', ex.etat === 'lue' && ex.vues === 3 && ex.etapes === 3 && ex.limites, JSON.stringify(ex)); await pg.waitForTimeout(500); await cap(pg, 'decouverte');
      const png = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1500; const g = c.getContext('2d'); const l = g.createLinearGradient(0, 0, 900, 1500); l.addColorStop(0, '#c9b79c'); l.addColorStop(1, '#5d7180'); g.fillStyle = l; g.fillRect(0, 0, 1200, 1500); for (let i = 0; i < 900; i++) { g.fillStyle = `rgb(${(i * 37) % 255} ${(i * 91) % 255} ${(i * 13) % 255} / .25)`; g.fillRect((i * 131) % 1200, (i * 197) % 1500, 40, 24); } return c.toDataURL('image/png').split(',')[1]; });
      await pg.locator('[data-dcv-fichier]').setInputFiles({ name: 'photo-inventee.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await pg.waitForSelector('[data-dcv-de="photo"][data-dcv-etat="lue"]', { timeout: 30000 }).catch(() => {});
      J.dit(vue, '« Essayer sur une photo » : marquée puis relue', (await pg.locator('[data-dcv-de="photo"][data-dcv-etat="lue"]').count()) === 1); await cap(pg, 'essai-photo');
      await pg.locator('[data-dcv-activer]').click(); await pg.waitForTimeout(1200); J.dit(vue, 'refermée : l’invitation a disparu', (await pg.locator('[data-dcv-invite]').count()) === 0);
      const vuAt = await pg.evaluate(() => localStorage.getItem('vrm_filigrane_decouverte')); J.dit(vue, 'vue une fois : retenu', /ouverte/.test(vuAt || ''), vuAt);
      await pg.goto(`${ICI}/?tab=settings`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4000); await pg.getByText('Stock et numéros', { exact: true }).first().click().catch(() => {}); await pg.waitForTimeout(1500); await pg.getByText('Mise en ligne', { exact: true }).first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForSelector('[data-pubr-marquer]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1500);
      const r = pg.locator('[data-pubr-marquer]').first(); J.dit(vue, 'réglages « Mise en ligne » : l’interrupteur et « Comment ça marche »', (await r.isVisible().catch(() => false)) && (await pg.locator('[data-pubr-marquer-comment]').count()) === 1); await r.scrollIntoViewIfNeeded().catch(() => {}); await cap(pg, 'reglage');
      J.dit(vue, 'aucune erreur de page', !L.erreurs.filter((x) => /pageerror/.test(x)).length, L.erreurs.filter((x) => /pageerror/.test(x)).join(' | '));
      await ctx.close().catch(() => {});
    } catch (e) { J.dit(vue, 'C a levé', false, e && e.message); }
  }
  await nav.close(); srv.close(); process.exit(J.fin() ? 1 : 0);
})();
