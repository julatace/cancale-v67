// « TOUT PU LA MERDE ICI » (1er janv. 2027, captures de Julien, « Créer une nouvelle annonce ») — la VRAIE app, l'IA et le modèle de détourage
// remplacés par des réponses fixes (aucun réseau). Ce qui est jugé :
//   P. les photos : l'article entier est détouré, les GROS PLANS (mètre, main, étiquette) gardent leur photo d'origine ;
//   R. le robot : tout est écrit ⇒ jamais « En pause », même si un champ a été touché ; sa barre ne recouvre plus rien ;
//   I. l'IA : la catégorie dite par l'IA est posée sur un VRAI rayon, la taille aussi (« à vérifier »), une marque hors liste se confirme ;
//   X. le prix : un seul « Pourquoi ? », « estimation » dit une fois, le compteur du mois à jour.
// BANC_DIST, BANC_PORT + PORT, BANC_LARGEUR=390|1512, SHOTS=<dossier>.
'use strict';
require('./_porte-banc.cjs'); process.env.BANC_DESIGN_V2 = 'defaut';
const fs = require('fs'), path = require('path'), M = require('./_publier-monde.cjs');
const pw = require(path.join(__dirname, '../../node_modules/playwright'));
const D = process.env.SHOTS || ''; if (D) fs.mkdirSync(D, { recursive: true });
const LARG = (process.env.BANC_LARGEUR || '390,1512').split(',').map(Number);
let n = 0, ko = 0; const ok = (nom, c, d = '') => { n++; if (!c) ko++; console.log((c ? '✓ ' : '✗ ') + nom + (c ? '' : '   → ' + String(d).slice(0, 300))); };
// Le faux modèle : 1re photo = un vêtement entier (+ une petite tache à côté) ; 2e = un mètre ; 3e = une main au bord ; 4e = un tissu coupé par deux bords.
const FAUX_ORT = () => {
  let k = 0; const T = 320;
  const formes = [(x, y) => (x > 70 && x < 250 && y > 30 && y < 290) || (x > 285 && x < 297 && y > 150 && y < 162), (x, y) => x > 140 && x < 175, (x, y) => x < 90 && y > 200, (x, y) => x < 230 && y > 90];
  window.ort = { env: { wasm: {} }, Tensor: class { constructor(t, d) { this.data = d; } }, InferenceSession: { create: async () => ({ inputNames: ['i'], outputNames: ['o'],
    run: async () => { const f = formes[Math.min(k++, 3)], d = new Float32Array(T * T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) d[y * T + x] = f(x, y) ? 1 : 0; return { o: { data: d } }; } }) } };
};
const REPONSE = { titre: 'x', description: '', motsCles: [], categorie: 'Hommes > Manteaux et vestes > Veste en jean', marque: 'Marque Inconnue Zed', taille: 'M', etat: 'Très bon état', couleurs: ['Noir'], matiere: '', defautsVus: [], prixEstime: 90 };
async function passe(nav, W, sombre) {
  const T = `${W} ${sombre ? 'sombre' : 'clair'}`, o = await M.ouvrir(nav, { W, sombre }), pg = o.pg; pg.setDefaultTimeout(9000);
  let i = 0; const snap = async (nom) => { if (D) { await pg.waitForTimeout(300); await pg.screenshot({ path: `${D}/${W}-${sombre ? 's' : 'c'}-${i++}-${nom}.png` }); } };
  const F = '[data-ea-creer]', touche = (sel) => pg.locator(sel).filter({ visible: true }).last().click();
  try {
    await pg.evaluate(FAUX_ORT); let utilise = 0, demandes = [];
    await pg.route('**/api/ai**', (r) => { let c = {}; try { c = r.request().postDataJSON() || {}; } catch (_) {}
      const etat = { ok: true, actif: true, branche: true, annonces: { utilise, total: 25 }, reponses: { utilise: 0, total: 100 } };
      if (c.action === 'demande') { demandes.push(c); if (c.sorte === 'annonce') utilise = 1; return r.fulfill({ json: c.sorte === 'annonce' ? { ok: true, texte: JSON.stringify(REPONSE) } : { ok: false, raison: 'pas-su' } }); }
      return r.fulfill({ json: etat }); });
    await pg.waitForSelector('[data-na-creer], [data-eg-publier]', { timeout: 45000 }); await pg.waitForTimeout(1000);
    await touche(W > 600 ? '[data-eg-publier]' : '[data-na-creer="annonces"]'); await pg.waitForSelector(F);
    await pg.setInputFiles('input[data-ea-fichiers]', await M.photos(nav, 'vetement', 4)); await pg.waitForSelector(`${F} [data-ea-photos="4"]`, { timeout: 20000 });
    // P
    const pli = pg.locator(`${F} [data-na-reglages-photos]`); if (await pli.getAttribute('data-na-pli') === 'ferme') await pli.locator('button, summary').first().click();
    const src = () => pg.evaluate(() => [...document.querySelectorAll('[data-ea-creer] [data-ea-photos] img')].map((e) => e.currentSrc || e.src));
    const avant = await src(); await pg.evaluate(() => { const e = document.querySelector('[data-ea-creer] [data-na-detourees]'); (e.closest('button') || e.querySelector('button, [role=switch], input') || e).click(); });
    await pg.waitForFunction(() => { const e = document.querySelector('[data-na-detourees]'); return e && Number(e.dataset.naDetourees) + Number(e.dataset.naDetourRates) >= 4; }, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(500);
    const det = await pg.evaluate(() => { const e = document.querySelector('[data-na-detourees]'); return [e.dataset.naDetourees, e.dataset.naDetourRates].join('/'); }), apres = await src();
    ok(`${T} P1. l'article entier est détouré, les trois gros plans gardés`, det === '1/3', det);
    ok(`${T} P2. les vignettes des gros plans n'ont pas bougé`, avant.length >= 4 && avant.filter((x) => apres.includes(x)).length === avant.length - 1, `${avant.length} / ${avant.filter((x) => apres.includes(x)).length}`);
    const tache = await pg.evaluate(async (l) => { const im = new Image(); im.src = l; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 200, 200); const d = x.getImageData(183, 84, 1, 1).data, b = x.getImageData(183, 20, 1, 1).data; return Math.max(...[0, 1, 2].map((k) => Math.abs(d[k] - b[k]))); }, apres.find((x) => !avant.includes(x)) || apres[0]);
    ok(`${T} P3. la petite tache à côté de l'article est effacée`, tache <= 8, tache); await snap('photos');
    // R, I
    await touche(`${F} [data-na-continuer="photos"]`); await pg.waitForSelector(`${F} [data-na-champ="categorie"]`);
    await pg.waitForSelector('[data-na-robot-etat="fini"], [data-na-robot-etat="ecrit"]', { timeout: 25000 }).catch(() => {});
    await pg.locator(`${F} [data-na-saisie="marque"]`).click(); await pg.waitForTimeout(2500);
    await pg.locator(`${F} [data-na-saisie="marque"]`).click(); await pg.waitForTimeout(900);
    const e = await pg.evaluate(() => { const b = [...document.querySelectorAll('.na-rb')].pop(), v = (k) => { const x = document.querySelector(`[data-ea-creer] [data-na-champ="${k}"]`); return x ? x.innerText.replace(/\s+/g, ' ') : ''; };
      const f = [...document.querySelectorAll('[data-na-robot-etat]')].pop(); return { etat: f && f.dataset.naRobotEtat, phrase: b && b.innerText, pos: b && getComputedStyle(b).position, manque: b && b.dataset.naRbManque, cat: v('categorie'), mc: (document.querySelector('[data-na-marque-confirmer]') || { dataset: {} }).dataset.naMarqueConfirmer, taille: (document.querySelector('[data-na-choix="taille"][aria-checked="true"]') || { dataset: {} }).dataset.naValeur }; });
    ok(`${T} R1. tout est écrit : jamais « En pause »`, e.etat === 'fini' && !/pause/i.test(e.phrase || ''), JSON.stringify(e));
    ok(`${T} R2. la barre finie défile avec la page, elle ne recouvre rien`, e.pos === 'relative', e.pos);
    ok(`${T} I1. la catégorie dite par l'IA est un vrai rayon de Vinted`, /Vestes en jean/.test(e.cat), e.cat);
    ok(`${T} I2. la taille lue est posée`, e.taille === 'M', JSON.stringify(e.taille));
    ok(`${T} I3. une marque hors liste se confirme d'un toucher`, e.mc === 'Marque Inconnue Zed', e.mc);
    ok(`${T} I4. rien d'inventé : il ne manque que la marque`, e.manque === 'marque', e.manque); await snap('details');
    await pg.locator('[data-na-marque-oui]').click().catch(() => {}); await pg.waitForTimeout(400);
    // X
    for (let t = 0; t < 2 && !(await pg.locator(`${F} [data-na-saisie="prix"]`).filter({ visible: true }).count()); t++) { await touche(`${F} [data-na-continuer]`); await pg.waitForTimeout(700); }
    await pg.waitForTimeout(700); await snap('prix');
    const x = await pg.evaluate(() => { const vis = (q) => [...document.querySelectorAll('[data-ea-creer] ' + q)].filter((z) => z.offsetParent); const c = vis('[data-na-prix-source]')[0] || (vis('.iac')[0] || document.body).closest('.na-carte') || document.body; const t = c.innerText; return { pq: c.querySelectorAll('.n-pourquoi').length, est: (t.match(/^\s*estimation\s*$/gim) || []).length, t }; });
    ok(`${T} X1. un seul « Pourquoi ? » dans la carte du prix`, x.pq === 1, x.pq + ' ' + x.t); ok(`${T} X2. « estimation » n'est pas redit`, x.est === 0, x.t);
    ok(`${T} X3. le compteur du mois dit ce qui a servi`, /1 sur 25/.test(x.t), x.t);
  } catch (e) { ok(`${T} le parcours va au bout`, false, e.message); await snap('casse'); }
  ok(`${T} E. aucune erreur de page`, !o.erreurs.length, o.erreurs.join(' | ')); await pg.context().close();
}
(async () => {
  await new Promise((r) => M.P.srv.listen(M.P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
  await Promise.all(LARG.map((W) => passe(nav, W, process.env.THEME ? process.env.THEME !== 'clair' : W < 600)));
  await nav.close(); console.log(`${n - ko}/${n} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.message); process.exit(1); });
