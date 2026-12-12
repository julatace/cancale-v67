// ════════════════════════════════════════════════════════════════════════════
//  BANC « VESTIAIRE : LA FICHE ET LE COMPTE » (12 déc., lot vestiaire — §2.11 : un vendeur dont Vestiaire est le site principal)
//  L'app ENTIÈRE (dist/, harnais du banc `nouveau-vendeur`), un vendeur SANS compte Vinted, base servie à la forme réelle
//  (projections `select=`), valeurs INVENTÉES (dépôt public). Il MESURE (data-* et valeurs rendues, §6.4) :
//   P1  Annonces (1512) : l'en-tête du groupe Vestiaire dit le PSEUDO lu (`profils_sites.vestiaire`), jamais le n° du compte ;
//   P2  la fiche d'une annonce Vestiaire EN LIGNE (390) : sa rangée Vestiaire `data-fiche-site-etat="en-ligne"` (jamais
//       « publier ») et son compte par son pseudo — pour le mot lu « on_sale » COMME pour « published » (la règle UNIQUE
//       `etatAnnonceVcBrut` ; avant, la fiche n'acceptait que published|online|active) ;
//   P3  la fiche d'une annonce Vestiaire À CORRIGER (390) : le titre de SON annonce (`data-fd-titre`), jamais « Sans titre »,
//       et sa photo (`data-fiche-heros-photo` posé) ; sa rangée dit l'état de modération (`corriger`).
//   P4  Aujourd'hui (390) : la case « Messages » COMPTE le non-lu Vestiaire (`data-n` = 1, `data-vestiaire` = 1), jamais
//       « 0 · aucun message non lu · + 1 ailleurs » (`data-sj-ailleurs` absent) — comme eBay depuis le 9 déc.
//  `SHOTS=dossier` : captures (à REGARDER, §6.2). `THEMES` (clair,sombre). Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(9600 + Math.floor(Math.random() * 300));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'clair,sombre');
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };

const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const MOI = '70000001', PSEUDO = 'banc.vendeur';
const IMG = (n) => `https://images.vestiairecollective.com/produit/${n}-1_1.jpg`;
const eur = (valeur) => ({ valeur, devise: 'EUR', cle: 'price' });
const it = (id, titre, statut) => ({ titre, statut, misEnLigne: iso(4), vueDepuis: iso(4), compte: MOI, photo: IMG(id), prix: eur(120), favoris: 3 });
const jeu = (statutEnLigne) => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, vrm_plateformes_affichees: ['vestiaire'] } },
  { id: 'vc_session', data: { capturedAt: iso(0.01), id: MOI, at: iso(0.01), comptes: { [MOI]: iso(0.01) }, source: 'page' } },
  { id: 'profils_sites', data: { vestiaire: { [MOI]: { nom: PSEUDO, nomLuLe: iso(0.01) } } } },
  { id: 'vc_messages', data: { capturedAt: iso(0.01), compteurs: { [MOI]: { messages: 1 } }, conversations: {
    '33334444-85000001': { productId: '85000001', nonLu: true, date: iso(0.1), apercu: 'Toujours disponible ?', apercuDeMoi: false, compte: MOI, titre: 'Mocassins inventés en ligne', photo: IMG('85000001'), source: 'notifications' } } } },
  { id: 'vc_ventes', data: { capturedAt: iso(0.01), ventes: {}, lectures: { ventes: { at: iso(0.01), complet: true } } } },
  { id: 'vc_listings', data: { capturedAt: iso(0.01), complet: true, total: 2, liens: {}, items: {
    '85000001': it('85000001', 'Mocassins inventés en ligne', statutEnLigne),
    '85000003': it('85000003', 'Bottines inventées à corriger', 'waiting_picture') } } },
];
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#EDEBE7"/><path d="M14 78c10-2 22-10 30-22 4-6 12-8 18-4l10 7c8 5 18 8 30 8 6 0 8 4 8 9v6H14z" fill="#3A3A40"/></svg>';
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
async function ouvrir(nav, W, sombre, statut, tab = 'annonces&site=vestiaire') {
  const o = await NV.ouvrir(nav, { W, sombre, base: { lignes: jeu(statut), comptes: [], ecritures: 0 }, tab });
  await o.pg.route(/images\.vestiairecollective\.com\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG }));
  if (tab.startsWith('annonces')) await o.pg.waitForSelector('[data-ad-rangee], [data-eg-article]', { timeout: 25000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
  return o;
}
async function ouvrirFiche(pg, titre) {
  // la rangée de CETTE annonce (son titre inventé est unique dans le jeu) ; « Brouillons » d'abord si elle n'est pas en ligne
  let r = pg.locator('[data-ad-rangee] .n-ar-corps', { hasText: titre }).first();
  if (!(await r.isVisible().catch(() => false))) { await pg.locator('[data-eg-segment="apublier"]').first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1500); r = pg.locator('[data-ad-rangee] .n-ar-corps', { hasText: titre }).first(); }
  await r.click({ timeout: 8000 }).catch(() => {});
  await pg.waitForSelector('[data-fd-titre]', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  return pg.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length;
    const t = [...document.querySelectorAll('[data-fd-titre]')].find(vis);
    const site = [...document.querySelectorAll('[data-fiche-site="vestiaire"]')].find(vis);
    const photo = [...document.querySelectorAll('[data-fiche-heros-photo]')].find(vis);
    return { titre: t ? t.textContent.trim() : null, etat: site ? site.getAttribute('data-fiche-site-etat') : null, ligne: site ? site.textContent.replace(/\s+/g, ' ').trim() : null,
      photo: photo ? photo.getAttribute('data-fiche-heros-photo') : null };
  });
}

(async () => {
  await new Promise((r) => NV.srv.listen(Number(process.env.BANC_PORT), r));
  const nav = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] } : {});
  try {
    for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      // P1 — l'ordinateur : l'en-tête du groupe
      { const o = await ouvrir(nav, 1512, sombre, 'published'); const T = `[1512 ${theme}]`;
        const noms = await o.pg.evaluate(() => [...document.querySelectorAll('.n-ad-compte-nom, [data-eg-groupe] .n-eg-compte, .n-eg-groupe-nom')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()));
        const tout = await o.pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
        dit(tout.includes('banc.vendeur'), `${T} P1 · le groupe Vestiaire dit le pseudo lu`, JSON.stringify(noms));
        dit(!/(^|\s|#)70000001(\s|$)/m.test(tout), `${T} P1 · le n° du compte n'est plus montré à la place du pseudo`, JSON.stringify(noms));
        await capture(o.pg, `1512-${theme}-annonces`);
        dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close(); }
      // P2 / P3 — le téléphone : les fiches
      for (const statut of ['on_sale', 'published']) {
        const o = await ouvrir(nav, 390, sombre, statut); const T = `[390 ${theme} ${statut}]`;
        const f = await ouvrirFiche(o.pg, 'Mocassins inventés en ligne');
        dit(f.etat === 'en-ligne', `${T} P2 · fiche : Vestiaire « en ligne » (jamais « publier »)`, JSON.stringify(f));
        dit(!!f.ligne && f.ligne.includes(PSEUDO), `${T} P2 · fiche : le compte Vestiaire par son pseudo`, JSON.stringify(f));
        dit(f.titre === 'Mocassins inventés en ligne', `${T} P2 · fiche : le titre de l'annonce`, JSON.stringify(f));
        await capture(o.pg, `390-${theme}-${statut}-fiche-en-ligne`);
        dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close();
      }
      { const o = await ouvrir(nav, 390, sombre, 'published', 'journee'); const T = `[390 ${theme} Aujourd'hui]`;
        await o.pg.waitForSelector('[data-case="messages"]', { timeout: 20000 }).catch(() => {});
        await o.pg.waitForTimeout(3500);
        const m = await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-case="messages"]')].find((e) => e.getClientRects().length);
          return c ? { n: c.getAttribute('data-n'), vc: c.getAttribute('data-vestiaire'), ailleurs: (c.querySelector('[data-sj-ailleurs]') || { getAttribute: () => null }).getAttribute('data-sj-ailleurs'), texte: c.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) } : null; });
        dit(!!m && m.n === '1', `${T} P4 · la case Messages compte le non-lu Vestiaire`, JSON.stringify(m));
        dit(!!m && m.vc === '1' && !m.ailleurs, `${T} P4 · ni « 0 », ni « + 1 ailleurs » : le non-lu est dans la case`, JSON.stringify(m));
        await capture(o.pg, `390-${theme}-aujourdhui`);
        dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close(); }
      { const o = await ouvrir(nav, 390, sombre, 'published'); const T = `[390 ${theme}]`;
        const f = await ouvrirFiche(o.pg, 'Bottines inventées à corriger');
        dit(f.titre === 'Bottines inventées à corriger', `${T} P3 · fiche « à corriger » : le titre de SON annonce, jamais « Sans titre »`, JSON.stringify(f));
        dit(!!f.photo && f.photo !== '0', `${T} P3 · fiche « à corriger » : sa photo`, JSON.stringify(f));
        dit(f.etat === 'corriger', `${T} P3 · fiche « à corriger » : l'état de modération sur la rangée Vestiaire`, JSON.stringify(f));
        await capture(o.pg, `390-${theme}-fiche-a-corriger`);
        dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' | '));
        await o.ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); NV.srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
