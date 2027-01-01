// LES ÉTATS DIFFICILES de « Créer une nouvelle annonce » (1er janv. 2027, v20-publier), dans la VRAIE app :
//   coupure (page rechargée au milieu : photos et champs reviennent), base en panne à « Créer », hors ligne à « Créer » (rien de perdu, et
//   c'est DIT), catalogue de Vinted jamais lu, sans abonnement (rien d'écrit). Captures : SHOTS=<dossier>. ETATS=coupure,panne… coupe le banc.
'use strict';
require('./_porte-banc.cjs'); process.env.BANC_DESIGN_V2 = 'defaut';
const fs = require('fs'), path = require('path'), M = require('./_publier-monde.cjs'), pw = require(path.join(__dirname, '../../node_modules/playwright'));
const D = process.env.SHOTS || ''; if (D) fs.mkdirSync(D, { recursive: true });
const E = (process.env.ETATS || 'coupure,panne,horsligne,sanscatalogue,sansabo,ia').split(','), W = Number(process.env.BANC_LARGEUR || 390);
let ko = 0, n = 0; const ok = (nom, c, d = '') => { n++; if (!c) ko++; console.log((c ? '✓ ' : '✗ ') + nom + (c ? '' : '   → ' + String(d).replace(/\n+/g, ' | ').slice(0, 400))); };
const F = '[data-ea-creer]', X = M.SUJETS.chaussure;
const texte = (pg) => pg.evaluate(() => [...document.querySelectorAll('.n-feuille')].map((e) => e.innerText).join('\n'));
async function monde(nav, opt) { const o = await M.ouvrir(nav, { W, ...opt }); o.pg.setDefaultTimeout(9000); o.snap = async (nom) => { if (D) { await o.pg.waitForTimeout(400); await o.pg.screenshot({ path: `${D}/${nom}-${W}.png` }); } }; return o; }
const entrer = async (pg) => { await pg.waitForSelector('[data-na-creer], [data-eg-publier]', { timeout: 45000 }); await pg.waitForTimeout(1200); await pg.locator(W > 600 ? '[data-eg-publier]' : '[data-na-creer="annonces"]').filter({ visible: true }).first().click(); await pg.waitForSelector(F); };
async function remplir(nav, pg) {
  await pg.setInputFiles('input[data-ea-fichiers]', await M.photos(nav, 'chaussure', 3)); await pg.waitForSelector(`${F} [data-ea-photos="3"]`, { timeout: 20000 });
  await pg.locator(`${F} [data-na-continuer]`).last().click(); await pg.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 25000 });
  await pg.locator(`${F} [data-na-saisie="marque"]`).fill(X.marque); await pg.locator(`${F} [data-na-saisie="modele"]`).fill(X.modele); await pg.waitForTimeout(900);
}
async function jusqua(pg) {
  await pg.locator(`${F} [data-na-ouvrir="categorie"]`).click(); await pg.waitForTimeout(400); await pg.locator('[data-arbre-recherche] input, input[data-arbre-recherche], [data-ca-recherche], input[type=search]').filter({ visible: true }).last().fill(X.q); await pg.waitForTimeout(400);
  await pg.locator('[data-fs-feuille-id]').first().click(); await pg.waitForTimeout(700); await pg.locator('[data-na-choix="taille"][data-na-valeur="42"]').click();
  await pg.locator(`${F} [data-na-continuer]`).last().click(); await pg.locator(`${F} [data-na-saisie="prix"]`).fill('65'); await pg.locator(`${F} [data-na-choix="colis"]`).nth(1).click(); await pg.locator(`${F} [data-na-continuer]`).last().click(); await pg.waitForTimeout(700);
}
const CAS = {
  async coupure(nav) { const o = await monde(nav, {}), pg = o.pg; await entrer(pg); await remplir(nav, pg); await pg.waitForTimeout(1500);
    await pg.reload({ waitUntil: 'domcontentloaded' }); await entrer(pg); await pg.waitForTimeout(1500); await o.snap('coupure-retour');
    const b = pg.locator('.na-offre-b.is-reprendre'); if (await b.count()) await b.first().click(); await pg.waitForTimeout(1500); await o.snap('coupure-reprise');
    const v = await pg.evaluate(() => { const g = (k) => (document.querySelector(`[data-ea-creer] [data-na-saisie="${k}"]`) || {}).value; return { m: g('marque'), mo: g('modele'), ph: document.querySelectorAll('[data-ea-creer] .na-galerie img, [data-ea-creer] .ea-tuile img').length }; });
    ok('coupure : la marque, le modèle et les 3 photos reviennent', v.m === 'Nike' && v.mo === 'Dunk Low' && v.ph >= 3, JSON.stringify(v)); return o; },
  async panne(nav) { const o = await monde(nav, {}), pg = o.pg; await entrer(pg); await remplir(nav, pg); await jusqua(pg); o.b.panneEcriture = true; const av = o.b.rows.length;
    await pg.locator(`${F} [data-na-continuer]`).last().click(); await pg.waitForTimeout(9000); await o.snap('panne'); const t = await texte(pg);
    ok('panne à « Créer » : c’est dit, aucune ligne écrite, jamais « prêt »', o.b.rows.length === av && !/est prêt à publier/i.test(t) && /connexion|réessa|enregistr|panne|répond|réseau/i.test(t), t);
    ok('panne : « Réessayer » est le geste principal, partir sans les photos vient en second', await pg.evaluate(() => { const r = document.querySelector('[data-ea-tout-reessayer]'), c = document.querySelector('[data-ea-continuer]'); return !!r && !!c && r.getBoundingClientRect().left >= c.getBoundingClientRect().left; }));
    o.b.panneEcriture = false; await pg.locator('[data-ea-tout-reessayer]').click({ timeout: 4000 }).catch(() => {}); await pg.waitForFunction(() => /prêt à publier/i.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {}); await o.snap('panne-apres');
    ok('la base revenue, « Créer » finit sans rien retaper', /prêt à publier/i.test(await texte(pg)) && /Nike Dunk Low/.test(await texte(pg)), await texte(pg)); return o; },
  async horsligne(nav) { const o = await monde(nav, {}), pg = o.pg; await entrer(pg); await remplir(nav, pg); await jusqua(pg); await pg.context().setOffline(true); o.b.panneEcriture = true;
    await pg.locator(`${F} [data-na-continuer]`).last().click(); const t0 = Date.now(); await pg.waitForFunction(() => document.querySelector('[data-ea-creer] .ea-raison, [data-ea-tout-reessayer]'), null, { timeout: 45000 }).catch(() => {}); await o.snap('horsligne'); const t = await texte(pg), s = Math.round((Date.now() - t0) / 1000);
    ok(`hors ligne à « Créer » : dit en moins de 15 s, jamais « prêt »`, s < 15 && !/est prêt à publier/i.test(t), s + ' s · ' + t); return o; },
  async sanscatalogue(nav) { const o = await monde(nav, { b: M.base({ catalogue: false, grilles: false }) }), pg = o.pg; await entrer(pg); await remplir(nav, pg); await pg.locator(`${F} [data-na-ouvrir="categorie"]`).click(); await pg.waitForTimeout(1200); await o.snap('sanscatalogue');
    const t = await texte(pg); ok('catalogue jamais lu : la feuille dit quoi faire, jamais une liste vide muette', /Vinted/.test(t) && /ordinateur|extension|ouvre|connect/i.test(t), t.slice(-500)); return o; },
  async sansabo(nav) { const o = await monde(nav, { abonnement: { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, statut: 'canceled', finPeriode: null, annuleFinPeriode: false, peutGerer: true, actif: false, acces: false, lecture: true, lectureSeule: true, mentionsCompletes: true } }), pg = o.pg; await pg.waitForTimeout(9000); await o.snap('sansabo'); const av = o.b.rows.length; const b = pg.locator('[data-na-creer="annonces"], [data-eg-publier]').filter({ visible: true }); if (await b.count()) await b.first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(1500); await o.snap('sansabo-clic');
    ok('sans abonnement : rien n’est écrit', o.b.rows.length === av, o.b.rows.length - av); return o; },
  // L'IA de Chrome (modèle inventé) à l'ordinateur : des phrases, jamais une clé ; les champs avant les explications.
  async ia(nav) { const o = await monde(nav, {}), pg = o.pg; await pg.addInitScript(() => { const s = { prompt: async () => '{"marque":"Nike","etat":"Très bon état","couleur":"Marron"}', destroy() {}, clone() { return Promise.resolve(s); }, addEventListener() {} }; const L = { availability: async () => 'available', create: async () => s, params: async () => ({ defaultTopK: 3, maxTopK: 8, defaultTemperature: 1 }) }; Object.defineProperty(window, 'LanguageModel', { value: L, configurable: true }); });
    await pg.reload(); await entrer(pg); await pg.setInputFiles('input[data-ea-fichiers]', await M.photos(nav, 'chaussure', 3)); await pg.waitForSelector(`${F} [data-ea-photos="3"]`, { timeout: 20000 }); await pg.locator(`${F} [data-na-continuer]`).last().click(); await pg.waitForSelector('[data-na-robot-etat]', { timeout: 25000 }); await pg.waitForTimeout(1200); await o.snap('ia-lit');
    const r = await pg.evaluate(() => { const f = document.querySelector('[data-ea-creer]'), c = f.querySelector('.na-carte'), p = document.querySelector('[data-na-continuer="details"]') || document.querySelector('[data-na-reprendre], [data-na-pause]'); return { brutes: (f.innerText.match(/\b[a-z]+[A-Za-z]*\.[a-z]+[a-zA-Z.]+\b/g) || []).filter((x) => !/\.(fr|com|center)$/.test(x)), champ: c && Math.round(c.getBoundingClientRect().top), h: innerHeight, clair: !!f.querySelector('[data-iac], .iac, [class*="iac"]') }; });
    ok('IA de Chrome : aucune clé de texte brute à l’écran', !r.brutes.length, JSON.stringify(r)); ok('IA de Chrome : le premier champ est à l’écran', r.champ != null && r.champ < r.h - 140, JSON.stringify(r)); console.log('  ' + JSON.stringify(r)); return o; },
};
(async () => {
  await new Promise((r) => M.P.srv.listen(M.P.PORT, r)); const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
  for (const e of E) { let o = null; try { o = await CAS[e](nav); ok(`${e} : aucune erreur de page`, !o.erreurs.length, o.erreurs.join(' | ')); await o.pg.context().close(); } catch (x) { ok(`${e} : va au bout`, false, x.message); } }
  await nav.close(); console.log(`${n - ko}/${n} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.message); process.exit(1); });
