require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA FICHE D'UN ARTICLE, BLOC eBAY » (23 déc., capture de Julien — privée, jamais dans le dépôt ; ici des données
//  INVENTÉES équivalentes : l'article N° 1, son annonce eBay au SKU VRM-1, sa règle d'offre lue il y a 12 jours, la marque
//  écrite « autry », eBay ouvert et Vestiaire fermé à ce compte).
//  Avant la suppression :
//   F4 la règle d'offre lue il y a plus de 24 h dit « à confirmer », jamais « lue il y a 12 j » comme si elle était actuelle ;
//   F5 aucun lien « Modifier » ni « Relire » dans la ligne des offres (« Modifier l'annonce » est le seul « Modifier ») ;
//   F6 la rangée Vestiaire, site fermé à ce compte, dit « Bientôt » et n'offre pas « Publier » ;
//   F7 la puce « Marque » dit « Autry » (le référentiel), le texte d'origine ne change pas.
//  Après « Supprimer d'eBay » (confirmé, eBay répond ok) :
//   F1 la rangée eBay de la fiche n'est plus « en ligne » (un seul état, une seule règle) ;
//   F2 plus de « Modifier l'annonce », « Photos », « Vidéo », ni ligne d'offres ; restent « Remettre en vente » et « Changer
//      l'article relié » ;
//   F3 « Supprimée d'eBay » écrit UNE fois, comme un état (aucun bouton mort qui le redit).
//  390 tactile, sombre ; captures dans SHOTS (avant / après, à REGARDER).
//   NODE_OPTIONS="--require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… SHOTS=dossier node scripts/bancs/fiche-ebay-supprimee.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const S = require('./ebay-seul.cjs');
const SHOTS = process.env.SHOTS || '';
const THEMES = String(process.env.THEMES || 'sombre').split(',').filter(Boolean);
const J = 86400e3;
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 400) : ''}`); };

const ID = S.ANNONCES[0].itemId;
const base = () => {
  const l = S.LIGNES().map((r) => r.id === 'ebay_listings' ? { ...r, data: { ...r.data, items: r.data.items.map((a, i) => i === 0 ? { ...a, title: 'basket autry reelwind blanc taille 36', detail: { specifics: { Marque: 'autry', Pointure: '36' }, photos: ['https://i.ebayimg.com/images/g/p1/s-l500.jpg'], currency: 'EUR' } } : a) } } : r);
  l.push({ id: 'ebay_offres', data: { items: { [ID]: { lu: true, devise: 'EUR', offresActives: true, accepte: 68, refuse: null, prix: Number(S.ANNONCES[0].price), offresFaites: null, lueA: Date.now() - 12 * J } }, capturedAt: Date.now() } });
  return l;
};

async function fiche(pg) {
  return pg.evaluate((id) => {
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const bloc = document.querySelector(`[data-ebay-fiche="${id}"]`);
    const rang = (s) => [...document.querySelectorAll(`[data-fiche-site="${s}"]`)].filter(vis);
    const eb = rang('ebay'), vc = rang('vestiaire');
    const dans = (sel) => (bloc ? [...bloc.querySelectorAll(sel)].filter(vis).length : -1);
    const regle = bloc && bloc.querySelector('[data-regle-offre-ligne]');
    const txt = bloc ? bloc.innerText : '';
    return {
      bloc: !!bloc, ebayEtats: eb.map((e) => e.getAttribute('data-fiche-site-etat')),
      vc: vc.map((e) => ({ etat: e.getAttribute('data-fiche-site-etat'), bientot: e.hasAttribute('data-fiche-site-bientot'), publier: e.hasAttribute('data-fiche-publier-sur'), t: e.innerText.replace(/\s+/g, ' ').slice(0, 60) })),
      modifier: dans('[data-ebay-revise-ouvrir]'), photos: dans('[data-ebay-photos-ouvrir]'), video: dans('[data-ebay-video-ouvrir]'), regle: dans('[data-regle-offre-ligne]'),
      remettre: dans('[data-ebay-remettre]'), changer: dans('[data-relier-changer]'),
      supprimeeN: (txt.match(/supprimée d[’']eBay/gi) || []).length,
      boutonMort: bloc ? [...bloc.querySelectorAll('button[disabled]')].filter((b) => /supprimée/i.test(b.innerText)).length : -1,
      regleTexte: regle ? regle.innerText.replace(/\s+/g, ' ') : '', regleBoutons: regle ? [...regle.querySelectorAll('button')].map((b) => b.innerText.trim()) : [],
      aConfirmer: !!(regle && regle.querySelector('[data-regle-a-confirmer]')),
      marque: bloc ? (bloc.querySelector('[data-ebay-spec="Marque"]') || { innerText: '' }).innerText : '',
      marqueTexte: bloc ? ([...bloc.querySelectorAll('span')].find((s) => /^Marque\s*:/.test(s.innerText.trim())) || { innerText: '' }).innerText : '',
    };
  }, ID);
}

(async () => {
  await new Promise((ok) => S.srv.listen(S.PORT, ok));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const th of THEMES) {
      const T = `[390 ${th}]`;
      const { ctx, pg, journal } = await S.ouvrir(nav, { W: 390, sombre: th === 'sombre', base: base() });
      // Le vendeur a choisi d'afficher Vestiaire (comme sur la capture de Julien) : la rangée Vestiaire existe.
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_plateformes_affichees', JSON.stringify({ sites: ['vinted', 'ebay', 'vestiaire'], at: Date.now() })); } catch (_) {} });
      // eBay ouvert, Vestiaire fermé (« Bientôt ») pour ce compte — la réponse du serveur (`ouvertes`).
      await pg.route('**/api/compte**', (r) => (/mode=abonnement/.test(r.request().url())
        ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, ouvertes: ['vinted', 'ebay'], plan: 'illimite', statut: 'active' }) })
        : r.fallback()));
      // Le chemin d'un vendeur (le même que ebay-regle-offre) : Annonces › eBay › « Fiche de l'annonce ».
      await pg.goto(`http://localhost:${S.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      for (let i = 0; i < 3; i++) { const f = pg.locator('button:has-text("Fermer")').filter({ visible: true }).first(); if (await f.count()) { await f.click().catch(() => {}); await pg.waitForTimeout(300); } }
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'annonces' })));
      await pg.waitForTimeout(600);
      const filtre = pg.locator('[data-filtre-site] button[data-site="ebay"]');
      if (await filtre.count() && (await filtre.first().getAttribute('aria-pressed')) !== 'true') await filtre.first().click({ timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(800);
      if (!(await pg.locator(`[data-ebay-carte-plus="${ID}"]`).count())) {
        const vu = (q) => pg.locator(q).filter({ visible: true }).first();
        if (!(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) await vu('[data-v4-rond="menu"]').click({ timeout: 5000 }).catch(() => {});
        if (!(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) { await vu('[data-eg-actions]').click({ timeout: 8000 }).catch(() => {}); await vu('[data-eg-avance]').click({ timeout: 5000 }).catch(() => {}); }
        await vu('[data-eg-ecran-site="ebay"]').click({ timeout: 15000 }).catch(() => {});
        await pg.waitForSelector('#vrm-sel-compte-ebay', { timeout: 15000 }).catch(() => {});
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'annonces' })));
        await pg.waitForTimeout(600);
        const c = pg.locator('[data-tache-sous] [data-section="annonces"]'); if (await c.count()) await c.first().click().catch(() => {});
        await pg.waitForTimeout(900);
      }
      const carte = pg.locator(`[data-ebay-carte-plus="${ID}"]`).first();
      await carte.waitFor({ timeout: 20000 }).catch(() => {});
      dit(await carte.count() > 0, `${T} l'annonce eBay N° 1 est listée (geste « Fiche de l'annonce »)`);
      await carte.click().catch(() => {});
      await pg.waitForSelector(`[data-ebay-fiche="${ID}"]`, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const av = await fiche(pg);
      dit(av.bloc, `${T} la fiche montre le bloc de l'annonce eBay`, av);
      dit(av.ebayEtats.includes('en-ligne'), `${T} avant : la rangée eBay dit « en ligne »`, av.ebayEtats);
      dit(av.aConfirmer && !/lue il y a/i.test(av.regleTexte), `${T} F4 règle lue il y a 12 j : « à confirmer », pas « lue il y a 12 j »`, av.regleTexte);
      dit(av.bloc && av.regle === 1 && !av.regleBoutons.some((b) => /^(Modifier|Relire)$/i.test(b)), `${T} F5 aucun « Modifier » ni « Relire » dans la ligne des offres`, av.regleBoutons);
      dit(av.vc.length > 0 && av.vc.every((r) => r.bientot && !r.publier), `${T} F6 Vestiaire fermé : « Bientôt », jamais « Publier »`, av.vc);
      dit(/Autry/.test(av.marque || av.marqueTexte) && !/autry/.test(av.marque || av.marqueTexte), `${T} F7 la puce Marque dit « Autry »`, av.marque || av.marqueTexte);
      if (SHOTS) { const el = await pg.$(`[data-ebay-fiche="${ID}"]`); if (el) await el.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `fiche-ebay-${th}-1-avant-suppression.png`) }); }
      // Supprimer d'eBay, confirmé : eBay répond ok (le faux eBay de ebay-seul.cjs rend { ok:true }).
      await pg.locator(`[data-ebay-supprimer="${ID}"]`).first().click().catch(() => {});
      await pg.waitForTimeout(500);
      await pg.locator('button:has-text("Oui, supprimer d’eBay")').first().click().catch(() => {});
      await pg.waitForTimeout(1800);
      const ap = await fiche(pg);
      dit(journal.ebay.includes('terminerannonce'), `${T} la suppression est partie (une fois, après SA confirmation)`, journal.ebay);
      dit(ap.ebayEtats.length > 0 && !ap.ebayEtats.includes('en-ligne'), `${T} F1 après suppression : la rangée eBay n'est plus « en ligne »`, ap.ebayEtats);
      dit(ap.modifier === 0 && ap.photos === 0 && ap.video === 0 && ap.regle === 0, `${T} F2 plus de Modifier / Photos / Vidéo / Offres sur une annonce supprimée`, ap);
      dit(ap.remettre === 1 && ap.changer === 1, `${T} F2 restent « Remettre en vente » et « Changer l'article relié »`, { remettre: ap.remettre, changer: ap.changer });
      dit(ap.supprimeeN === 1 && ap.boutonMort === 0, `${T} F3 « Supprimée d'eBay » écrit une fois, aucun bouton mort`, { n: ap.supprimeeN, mort: ap.boutonMort });
      if (SHOTS) { const el = await pg.$(`[data-ebay-fiche="${ID}"]`); if (el) await el.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `fiche-ebay-${th}-2-apres-suppression.png`) }); }
      dit(journal.erreurs.length === 0, `${T} aucune erreur de page`, journal.erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', e && e.stack); }
  await nav.close(); S.srv.close();
  console.log(ko ? `\n❌ Fiche, bloc eBay : ${ko} défaut(s)` : '\n✅ Fiche, bloc eBay : tout est vert');
  process.exit(ko ? 1 : 0);
})();
