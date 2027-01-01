// ⚠️ CE BANC PUBLIE UN ARTICLE DE BOUT EN BOUT, dans la VRAIE app, pour quatre catégories (chaussures, vêtement, enfant, livre).
// (1er janv. 2027, v20-publier) Ce qui est jugé :
//   A. étape 1 : les photos d'abord ; les réglages sous UN pli, tous présents dedans ;
//   B. étape 2 : l'écran s'ouvre EN HAUT ; tant qu'un champ obligatoire est vide la barre le NOMME (jamais « Rempli », jamais une coche) ;
//      un toucher mène au premier ; une fois rempli, plus rien ne manque — sans taille pour un livre (la grille servie par Vinted le dit) ;
//   C. étape 4 : les comptes se touchent directement ;
//   D. « Créer » finit : l'article a son N°, la fiche écrite porte les valeurs choisies ;
//   E. combien de TOUCHERS et de champs tapés (budget), aucune erreur de page, aucun débordement.
// BANC_LARGEUR=390|1512 et SUJETS=chaussure,livre coupent le banc. Captures : SHOTS=<dossier>.
'use strict';
require('./_porte-banc.cjs'); process.env.BANC_DESIGN_V2 = 'defaut';
const fs = require('fs'), path = require('path'), M = require('./_publier-monde.cjs');
const pw = require(path.join(__dirname, '../../node_modules/playwright'));
const D = process.env.SHOTS || ''; if (D) fs.mkdirSync(D, { recursive: true });
const LARG = (process.env.BANC_LARGEUR || '390,1512').split(',').map(Number), QUI = (process.env.SUJETS || 'chaussure,vetement,enfant,livre').split(',');
let ko = 0, n = 0; const ok = (nom, c, d = '') => { n++; if (!c) ko++; console.log((c ? '✓ ' : '✗ ') + nom + (c ? '' : '   → ' + String(d).slice(0, 260))); };
async function parcours(nav, sujet, W, sombre) {
  const X = M.SUJETS[sujet], T = `${sujet} ${W} ${sombre ? 'sombre' : 'clair'}`, o = await M.ouvrir(nav, { W, sombre }), pg = o.pg; pg.setDefaultTimeout(9000);
  let i = 0, touchers = 0, tapes = 0;
  const snap = async (nom) => { if (!D) return; await pg.waitForTimeout(350); await pg.screenshot({ path: `${D}/${sujet}-${W}-${sombre ? 's' : 'c'}-${i++}-${nom}.png` }); };
  const F = '[data-ea-creer]', touche = async (sel, opt = {}) => { touchers++; await pg.locator(sel).filter({ visible: true }).last().click(opt); };
  const tape = async (cle, v) => { tapes++; await pg.locator(`${F} [data-na-saisie="${cle}"]`).fill(v); };
  const lire = (sel, a) => pg.evaluate(([s, k]) => { const e = [...document.querySelectorAll(s)].pop(); return e ? (k ? e.getAttribute(k) : e.innerText) : null; }, [sel, a]);
  const haut = () => pg.evaluate(() => { let e = [...document.querySelectorAll('[data-na-flux]')].pop(); while (e && !(e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e ? Math.round(e.scrollTop) : 0; });
  const deb = () => pg.evaluate(() => { const f = [...document.querySelectorAll('[data-na-flux]')].pop(), w = innerWidth; return [...f.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.right > w + 1 && !e.closest('.ea-grille, [class*="bande"], svg'); }).slice(0, 3).map((e) => e.className); });
  try {
    await pg.waitForSelector('[data-na-creer], [data-eg-publier]', { timeout: 45000 }); await pg.waitForTimeout(1200);
    await touche(W > 600 ? '[data-eg-publier]' : '[data-na-creer="annonces"]'); await pg.waitForSelector(F);
    await pg.setInputFiles('input[data-ea-fichiers]', await M.photos(nav, sujet, 4)); touchers += 2;   // « Importer » puis le choix des photos
    await pg.waitForSelector(`${F} [data-ea-photos="4"]`, { timeout: 20000 }).catch(() => {}); await snap('photos');
    // A
    const plis = await pg.evaluate(() => { const p = document.querySelector('[data-na-reglages-photos]'), g = document.querySelector('[data-ea-photos]'); if (!p || !g) return null; return { etat: p.dataset.naPli, apres: !!(g.compareDocumentPosition(p) & 4), dedans: ['[data-na-etat-ia]', '[data-ea-marquer], [data-pp-marquer], [role="switch"], button'].every((s) => p.querySelector('.na-pli-corps ' + s)) }; });
    ok(`${T} A1. les photos d'abord, les réglages sous un pli fermé qui les contient`, plis && plis.etat === 'ferme' && plis.apres && plis.dedans, JSON.stringify(plis));
    ok(`${T} A2. rien ne déborde à l'étape photos`, !(await deb()).length, JSON.stringify(await deb()));
    // B
    await touche(`${F} [data-na-continuer="photos"]`); await pg.waitForSelector(`${F} [data-na-champ="categorie"]`); await pg.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(500); await snap('details');
    ok(`${T} B1. « Les détails » s'ouvre en haut`, (await haut()) < 40, await haut());
    const m0 = (await lire('.na-rb', 'data-na-rb-manque')) || '';
    ok(`${T} B2. les champs vides sont nommés, pas « Rempli »`, /categorie/.test(m0) && /marque/.test(m0) && !/Rempli/.test(await lire('.na-rb-phrase') || ''), m0 + ' · ' + await lire('.na-rb-phrase'));
    await touche('[data-na-rb-aller]'); await pg.waitForTimeout(700);
    ok(`${T} B3. un toucher mène au premier champ vide`, await pg.evaluate(() => { const e = document.querySelector('[data-na-champ="categorie"]').getBoundingClientRect(); return e.top >= 0 && e.bottom <= innerHeight; }));
    await touche(`${F} [data-na-ouvrir="categorie"]`); await pg.waitForTimeout(500);
    await pg.locator('[data-arbre-recherche] input, input[data-arbre-recherche], [data-ca-recherche], input[type=search]').filter({ visible: true }).last().fill(X.q); tapes++; await pg.waitForTimeout(500); await snap('categorie');
    await pg.locator('[data-fs-feuille-id]').filter({ visible: true }).first().click(); touchers++; await pg.waitForTimeout(700);
    if (X.marque) await tape('marque', X.marque); else { await pg.locator('[data-na-sans-marque]').click({ timeout: 3000 }).then(() => touchers++).catch(() => {}); }
    if (sujet === 'livre') { const q = (await lire('.na-rb', 'data-na-rb-manque')) || ''; ok(`${T} B8. sans son titre, un livre n'est pas « prêt » et rien n'est inventé`, /titre/.test(q), q); }
    if (X.modele) await tape('modele', X.modele);
    if (X.taille) await touche(`[data-na-choix="taille"][data-na-valeur="${X.taille}"]`);
    if (!X.taille) ok(`${T} B4. pas de taille demandée pour un livre`, !(await pg.locator(`${F} [data-na-saisie="taille"], ${F} [data-na-choix="taille"]`).filter({ visible: true }).count()));
    for (const k of ['etat', 'couleur']) if (((await lire('.na-rb', 'data-na-rb-manque')) || '').includes(k)) { await pg.locator(`${F} [data-na-choix="${k}"]`).nth(k === 'etat' ? 2 : 5).click(); touchers++; }
    await pg.waitForTimeout(600); await snap('details-remplis');
    const m1 = await lire('.na-rb', 'data-na-rb-manque');
    ok(`${T} B5. tout rempli : plus rien ne manque`, m1 === '', m1); ok(`${T} B6. rien ne déborde aux détails`, !(await deb()).length, JSON.stringify(await deb()));
    ok(`${T} B7. le titre écrit par VRM se lit et ne dit jamais « sans marque »`, await pg.evaluate(() => { const e = document.querySelector('[data-ea-creer] [data-na-saisie="titre"]'), t = e.value || e.placeholder; return t.length > 5 && !/sans marque/i.test(t); }), await lire('[data-ea-creer] [data-na-saisie="titre"]', 'placeholder'));
    // Prix, où, prêt
    await touche(`${F} [data-na-continuer]`); await pg.waitForSelector(`${F} [data-na-saisie="prix"]`); await snap('prix'); await tape('prix', X.prix);
    if (!(await pg.locator(`${F} [data-na-choix="colis"][aria-checked="true"]`).count())) { await pg.locator(`${F} [data-na-choix="colis"]`).nth(1).click(); touchers++; } await snap('prix-ok');
    await touche(`${F} [data-na-continuer]`); await pg.waitForTimeout(900); await snap('ou');
    const nc = await pg.locator(`${F} [data-ea-ou]`).filter({ visible: true }).count();
    ok(`${T} C1. les comptes se touchent directement`, nc > 0, nc); if (nc) { await pg.locator(`${F} [data-ea-ou]`).filter({ visible: true }).first().click(); touchers++; await pg.waitForTimeout(400); }
    await snap('ou-choisi');
    const avant = o.b.rows.length; await touche(`${F} [data-na-continuer]`); await pg.waitForFunction(() => { const t = [...document.querySelectorAll('.n-feuille')].map((e) => e.innerText).join(' '); return /N°\s?\d/.test(t) && !/en cours|Réservation du N/i.test(t); }, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1200); await snap('fin');
    const fiche = () => [...o.b.main, ...o.b.rows].map((r) => r.data).filter(Boolean).flatMap((d) => [d, ...Object.values(d).filter((x) => x && typeof x === 'object').flatMap((x) => Object.values(x))]).find((d) => d && d.categorie === X.cat && String(d.prix).replace('.00', '') === X.prix);
    let f = fiche(); for (let t = 0; t < 40 && !f; t++) { await pg.waitForTimeout(250); f = fiche(); }   // l'enregistrement est différé : on attend l'ÉTAT, pas un délai
    ok(`${T} D1. la fiche est écrite avec ce qui a été choisi`, f && (!X.taille || f.taille === X.taille) && f.numero != null, JSON.stringify({ avant, apres: o.b.rows.length, f: f && { n: f.numero, t: f.taille, titre: f.titre } }));
    ok(`${T} D2. aucune photo perdue, aucune erreur dite`, !/pas enregistr|échou/i.test(await pg.evaluate(() => [...document.querySelectorAll('.n-feuille')].map((e) => e.innerText).join(' '))), await lire('.n-feuille'));
    console.log(`  ${T} : ${touchers} touchers, ${tapes} saisies`); ok(`${T} E1. au plus 18 touchers et 5 saisies`, touchers <= 18 && tapes <= 5, `${touchers}/${tapes}`);
  } catch (e) { ok(`${T} le parcours va au bout`, false, e.message); await snap('casse'); }
  ok(`${T} E2. aucune erreur de page`, !o.erreurs.length, o.erreurs.join(' | ')); await pg.context().close();
}
(async () => {
  await new Promise((r) => M.P.srv.listen(M.P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
  const l = []; for (const W of LARG) QUI.forEach((s, i) => l.push([s, W, process.env.THEME ? process.env.THEME !== 'clair' : i % 2 === 0]));
  for (const a of l) await parcours(nav, ...a);
  await nav.close(); console.log(`${n - ko}/${n} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.message); process.exit(1); });
