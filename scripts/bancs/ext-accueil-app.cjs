require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « LOTS À PROPOSER » ET « RÉPONSES DE L'ARTICLE » DANS L'APP (23 déc., ext. 5.783 `lotgroupe` / `reponsesarticle`)
//
//  L'app RENDUE (dist/, ou BANC_DIST), base INVENTÉE (dépôt public). Il juge (data-* rendus) :
//    L1  Favoris : la ligne `vrm_lots_{uid}` de l'extension ⇒ « Lots à proposer » : le lot au prix calculé (≥ plancher) seul,
//        un lot sous son plancher (forgé) JAMAIS montré ; « N lot sans prix plancher » dit dessous ;
//    L2  l'extension de ce compte n'est pas connectée (banc : aucune présence) ⇒ « Envoyer » éteint (data-lotg-permis=non) et
//        un toucher ne dépose AUCUNE commande (aucune écriture `vrm_dist_*`) ;
//    R1  la fiche d'un article : « Réponses de l'article » lit `vrm_reponses_article` par IDENTITÉ (le n° d'annonce), montre
//        SES réponses ; « Noter une réponse » ⇒ une écriture de CETTE ligne (comparer-et-échanger), sous le n° d'annonce ;
//    R2  la ligne pas lue (503) ⇒ « — » et pourquoi, aucune saisie proposée.
//  Captures 1512 et 390, clair et sombre, à REGARDER : `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
// (1er janv. 2027) Sans l'app construite, le banc plantait sur « net::ERR… » sans dire pourquoi : il le dit, et reste un échec.
const DIST_ICI = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
if (!fs.existsSync(path.join(DIST_ICI, 'index.html'))) { console.log(`❌ ext-accueil-app : l'app n'est pas construite (${DIST_ICI}/index.html absent). Lance « npm run build » d'abord. Rien n'a été jugé.`); process.exit(2); }
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'ext-accueil-app');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };

function baseAvec({ notes = true } = {}) {
  const b = P.base({ comptes: 1, formeReelle: true });
  const uid = String(b.accounts[0].vinted_user_id);
  const at = new Date(Date.now() - 600000).toISOString();
  b.rows.push({ id: 'vrm_lots_' + uid, data: { v: 1, uid, at, ver: '5.783.0', sansPlancher: 1, exclus: 0, lots: [
    { receiver: '501', pseudo: 'acheteur_banc', n: 2, items: [{ itemId: '7001', titre: 'Nike Air Max 90 42', prix: 6000 }, { itemId: '7002', titre: 'Adidas Samba 41', prix: 6500 }], prixC: 11200, sommeC: 12500, plancherC: 9000 },
    { receiver: '502', pseudo: 'sous_plancher', n: 2, items: [{ itemId: '7003', titre: 'Puma 42', prix: 3000 }, { itemId: '7004', titre: 'Asics 43', prix: 3000 }], prixC: 4000, sommeC: 6000, plancherC: 5000 },
  ] } });
  // Un article PAR IDENTITÉ : le premier n° d'annonce numéroté de la base inventée.
  const m = b.main[0].data, nums = m.vinted_annonce_numeros || {};
  const id = Object.keys(nums).find((k) => /^\d{5,}$/.test(k) && nums[k] && nums[k].numero != null) || '';
  b.idArticle = id; b.num = id ? String(nums[id].numero) : '';
  if (notes && id) b.rows.push({ id: 'vrm_reponses_article', data: { v: 1, rev: 3, articles: { [id]: [{ id: 'aaaa1', sujet: 'taille', texte: 'Elles taillent normalement.', at: Date.now() - 3600000 }] } } });
  b.uid = uid;
  return b;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const [W, sombre] of [[1512, false], [1512, true], [390, false], [390, true]]) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      if (process.env.BANC_VUES && !process.env.BANC_VUES.split(',').includes(nom)) continue;   // ex. BANC_VUES=390-clair,390-sombre
      console.log(`\n▶ ${nom}`);
      // ── L ──
      { const b = baseAvec();
        const ecrits = [];
        const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=favoris' });
        pg.on('request', (q) => { if (q.method() !== 'GET') ecrits.push(decodeURIComponent(q.url()) + ' ' + (q.postData() || '').slice(0, 200)); });
        try {
          await pg.waitForSelector('[data-lotg]', { timeout: 40000 }).catch(() => {});
          await pg.locator('[data-lotg]').first().scrollIntoViewIfNeeded().catch(() => {});
          await pg.waitForTimeout(500);
          const e = await pg.evaluate(() => { const r = document.querySelector('[data-lotg]'); if (!r) return null; return { n: r.getAttribute('data-lotg'), lots: [...r.querySelectorAll('[data-lotg-lot]')].map((x) => x.getAttribute('data-lotg-lot') + ':' + x.getAttribute('data-lotg-prix')), sp: (r.querySelector('[data-lotg-sans-plancher]') || {}).innerText || '', permis: [...r.querySelectorAll('[data-lotg-permis]')].map((x) => x.getAttribute('data-lotg-permis')), texte: r.innerText.replace(/\s+/g, ' ') }; });
          dit(e && e.n === '1' && JSON.stringify(e.lots) === '["501:11200"]' && /1 lot sans prix plancher/.test(e.sp), `L1 ${nom} : le lot au prix calculé seul (le lot forgé sous son plancher jamais montré), « 1 lot sans prix plancher »`, e);
          // (1er janv. 2027) Le lot se lit : un article par ligne, la raison UNE fois, le bouton dans la carte, sur la ligne du prix.
          const c = await pg.evaluate(() => { const r = document.querySelector('[data-lotg-lot]'); if (!r) return null; const b = (q) => { const x = r.querySelector(q); return x ? x.getBoundingClientRect() : null; }, k = r.getBoundingClientRect(), bt = b('[data-lotg-envoyer]'), px = b('.lotg-prix b'); return { arts: r.querySelectorAll('[data-lotg-article]').length, raisons: document.querySelectorAll('[data-lotg-raison]').length, droite: bt ? Math.round(k.right - bt.right) : null, ligne: bt && px ? px.top > bt.top && px.bottom < bt.bottom : false }; });
          dit(c && c.arts === 2 && c.raisons === 1 && c.droite >= 0 && c.droite <= 20 && c.ligne, `L4 ${nom} : un article par ligne, la raison une fois, le bouton à droite du prix`, c);
          dit(e && JSON.stringify(e.permis) === '["non"]', `L2 ${nom} : extension pas connectée ⇒ « Envoyer » éteint`, e);
          await pg.screenshot({ path: path.join(SHOTS, `lots-${nom}.png`) });
          await pg.locator('[data-lotg-envoyer]').first().click({ force: true }).catch(() => {});
          await pg.waitForTimeout(700);
          dit(!ecrits.some((u) => /vrm_dist|adist|commande/i.test(u)), `L2 ${nom} : un toucher ne dépose aucune commande`, ecrits.slice(0, 3));
          dit(!erreurs.length, `L ${nom} : aucune erreur`, erreurs);
        } catch (x) { dit(false, 'L ' + nom, String(x && x.stack || x).slice(0, 400)); }
        await ctx.close(); }
      // ── R ──
      for (const panne of [false, true]) {
        const b = baseAvec();
        if (!b.num) { dit(false, 'R base : un article numéroté'); break; }
        const ecrits = [];
        const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=annonces' });
        if (panne) await pg.route(/vrm_reponses_article/, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
        pg.on('request', (q) => { if (q.method() !== 'GET' && /vrm_reponses_article/.test(decodeURIComponent(q.url() + (q.postData() || '')))) ecrits.push({ m: q.method(), u: decodeURIComponent(q.url()), b: q.postData() || '' }); });
        try {
          await pg.waitForSelector('[data-eg-article], [data-fiche-ligne]', { timeout: 45000, state: 'attached' }).catch(() => {});
          await pg.waitForTimeout(1500);
          // L'écran monté sur une machine chargée peut ne pas encore écouter : la demande est refaite tant que la fiche n'est pas là.
          for (let k = 0; k < 4 && !(await pg.$(`[data-fiche-paire="${b.num}"]`)); k++) {
            await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: x })), b.num);
            await pg.waitForSelector(`[data-fiche-paire="${b.num}"]`, { timeout: 8000 }).catch(() => {});
          }
          // Au téléphone (fiche v4), les réponses sont rangées sous « Plus » avec les questions : une rangée à toucher.
          // (« … » en haut ⇒ « Plus »).
          if (!(await pg.$('[data-rart-fiche]'))) {
            await pg.waitForTimeout(1500);
            if (!(await pg.$('[data-rart-fiche]'))) {
              await pg.locator('[data-fd-v4-plus]').first().click().catch(() => {});
              await pg.waitForSelector('[data-fd-v4-reste]', { timeout: 5000 }).catch(() => {});
              await pg.waitForTimeout(400);
              await pg.locator('[data-fd-v4-reste]').first().click().catch(() => {});
            }
          }
          await pg.waitForSelector('[data-rart-fiche]', { timeout: 15000 }).catch(() => {});
          await pg.waitForFunction(() => { const g = document.querySelector('[data-rart-article]'); return g && g.getAttribute('data-rart-n') !== 'lecture'; }, null, { timeout: 10000 }).catch(() => {});
          await pg.locator('[data-rart-fiche]').first().scrollIntoViewIfNeeded().catch(() => {});
          await pg.waitForTimeout(400);
          const e = await pg.evaluate(() => { const g = document.querySelector('[data-rart-article]'); if (!g) return null; return { item: g.getAttribute('data-rart-article'), n: g.getAttribute('data-rart-n'), notes: [...g.querySelectorAll('[data-rart-note]')].map((x) => x.getAttribute('data-rart-sujet')), ouvrir: !!g.querySelector('[data-rart-ouvrir]'), texte: g.innerText.replace(/\s+/g, ' ') }; });
          if (!panne) {
            dit(e && e.item === b.idArticle && e.n === '1' && JSON.stringify(e.notes) === '["taille"]' && /taillent normalement/.test(e.texte), `R1 ${nom} : la fiche montre SES réponses de CETTE annonce (identité)`, e);
            await pg.screenshot({ path: path.join(SHOTS, `fiche-${nom}.png`) });
            await pg.locator('[data-rart-ouvrir]').first().click().catch(() => {});
            await pg.waitForTimeout(300);
            await pg.locator('[data-rart-sujet-choix]').first().selectOption('boite').catch(() => {});
            await pg.locator('[data-rart-texte]').first().fill('Oui, boîte d’origine.').catch(() => {});
            await pg.locator('[data-rart-form]').first().scrollIntoViewIfNeeded().catch(() => {});
            await pg.screenshot({ path: path.join(SHOTS, `fiche-noter-${nom}.png`) });
            await pg.locator('[data-rart-ranger]').first().click().catch(() => {});
            await pg.waitForTimeout(900);
            const w = ecrits.find((x) => x.m === 'PATCH' || x.m === 'POST');
            let d = null; try { const j = JSON.parse(w.b); d = Array.isArray(j) ? j[0].data : j.data; } catch (_) {}
            const l = d && d.articles && d.articles[b.idArticle];
            dit(w && /data->>rev=eq\.3/.test(w.u) && l && l.length === 2 && l[1].sujet === 'boite' && l[1].texte === 'Oui, boîte d’origine.' && d.rev === 4, `R1 ${nom} : « Ranger » ⇒ la ligne dédiée, gardée par rev (comparer-et-échanger), sous le n° d’annonce`, { w: w && w.u, d });
          } else {
            dit(e && e.n === 'pas-su' && !e.ouvrir && /—/.test(e.texte), `R2 ${nom} : ligne pas lue ⇒ « — » et pourquoi, aucune saisie`, e);
            dit(!ecrits.length, `R2 ${nom} : aucune écriture`, ecrits);
          }
          dit(!erreurs.length, `R ${nom}${panne ? ' panne' : ''} : aucune erreur`, erreurs);
        } catch (x) { dit(false, 'R ' + nom, String(x && x.stack || x).slice(0, 400)); }
        await ctx.close();
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-accueil-app : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
