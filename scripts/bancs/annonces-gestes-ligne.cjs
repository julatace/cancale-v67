// ════════════════════════════════════════════════════════════════════════════
//  ANNONCES : LES GESTES D'UN ARTICLE DANS SA LIGNE, LA PILULE QUI DIT CE QU'ELLE FAIT, PAS DE TRI SUR DU VIDE
//  (12 déc., lot annonces-suite — suite de `annonces-nouvel-article`, docs/passation/2026-12-12-annonces-suite.md)
//  La VRAIE app (`dist`), la base de démonstration INVENTÉE (`_base-demo-v4`, 214 annonces, aucune extension reliée : la porte
//  `peutAgir` refuse — c'est précisément ce qu'on vérifie : le « ⋯ » d'une ligne refuse COMME la sélection). Jugé par attributs :
//    G1 · 1512 : le « ⋯ » d'une ligne en ligne porte Modifier, Baisser le prix, Republier (`data-tt-plus-choix="geste:…"`), sous le
//         MÊME nom que leur entrée de « Choisir une action » (`data-tt-action`) ;
//    G2 · 1512 : chaque geste de la ligne est permis / refusé EXACTEMENT comme la même action sur cette seule ligne cochée
//         (`data-tt-plus-permis` ⇔ `data-tt-action-permis`), et refusé il dit sa raison (le même chemin, la même porte) ;
//    G3 · 390 : la sélection d'un geste (« Modifier les articles ») — la pilule dit « tout » ; un toucher coche TOUT ce qui est
//         affiché (`data-eg-n` = le nombre de rangées cochables) et elle dit alors « rien » ;
//    G4 · 390 : « Brouillons » vide n'a pas d'en-tête de tri (`data-ad-v4-tri`) ; « En ligne » (une liste) l'a.
//    node scripts/bancs/annonces-gestes-ligne.cjs   (BANC_DIST=<dist> · VUES=390-sombre,… · BANC_CAPTURES=<dossier>)
//  Captures à REGARDER (§6.2). Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
fs.mkdirSync(CAPT, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const GESTES = ['modifier', 'baisser', 'recreer'];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };
const nu = (t) => String(t || '').replace(/\s+/g, ' ').trim();

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair'; const tel = W < 760;
      let o = null;
      try {
        o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url: '/?tab=annonces', dsf: 1, ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        const pg = o.pg;
        await pg.waitForSelector('[data-eg-ecran]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(3500);
        if (!tel) {
          await pg.waitForSelector('[data-tt-plus]', { timeout: 30000 }).catch(() => {});
          // (1er janv.) Depuis le 31 déc. (v19-onglets, src/natif/TableauTravail.jsx `menuCarte`), En ligne s'ouvre en GRILLE : le « ⋯ » est
          // sur la carte. On lit d'abord celui de la carte, puis on passe en liste (le bouton de l'écran) : G0 exige les mêmes gestes des deux côtés.
          const lireCarte = async () => {
            const b = pg.locator('.px-carte-plus [data-tt-plus]').filter({ visible: true }).first(); if (!await b.count()) return null;
            const cle = await b.getAttribute('data-tt-plus'); await b.click(); await pg.waitForTimeout(500);
            const gestes = await pg.evaluate(() => [...document.querySelectorAll('[data-tt-plus-choix^="geste:"]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-tt-plus-choix').slice(6) + (e.getAttribute('data-tt-plus-permis') !== 'non' ? '' : ' (refusé)')));
            // Chaque entrée se TOUCHE : rien ne la coupe ni ne la recouvre (la carte coupait le menu, la barre d'outils passait dessus).
            const couvertes = await pg.evaluate(() => [...document.querySelectorAll('[data-tt-plus-choix]')].filter((e) => e.getClientRects().length).filter((e) => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(x && e.contains(x)); }).map((e) => e.getAttribute('data-tt-plus-choix')));
            await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-carte.png`) });
            dit(!couvertes.length, `${vue} G0 : chaque entrée du « ⋯ » de la carte se touche`, `coupées ou recouvertes : ${couvertes.join(', ')}`);
            await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); return { cle, gestes };
          };
          const carte = await lireCarte();
          dit(!!carte, `${vue} G0 : une carte de la grille avec son « ⋯ »`);
          await pg.locator('button[data-tt-vue="liste"]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
          await pg.waitForSelector('tr[data-tt-ligne] [data-tt-plus]', { timeout: 15000 }).catch(() => {});
          // La 1re ligne « En ligne » et son « ⋯ ».
          const ligne = await pg.evaluate((c) => { const ls = [...document.querySelectorAll('tr[data-tt-ligne]')].filter((e) => e.getClientRects().length && e.querySelector('[data-tt-plus]')); const l = ls.find((e) => e.getAttribute('data-tt-ligne') === c) || ls[0]; return l ? l.getAttribute('data-tt-ligne') : null; }, carte && carte.cle);
          dit(!!ligne, `${vue} : une ligne avec son « ⋯ »`);
          if (!ligne) continue;
          await pg.locator(`tr[data-tt-ligne="${ligne}"] [data-tt-plus]`).first().click();
          await pg.waitForTimeout(500);
          const menuLigne = await pg.evaluate(() => [...document.querySelectorAll('[data-tt-plus-choix^="geste:"]')].filter((e) => e.getClientRects().length).map((e) => ({ cle: e.getAttribute('data-tt-plus-choix').slice(6),
            libelle: (e.querySelector('.n-tt-choix-libelle') ? e.querySelector('.n-tt-choix-libelle').firstChild.textContent : e.innerText), permis: e.getAttribute('data-tt-plus-permis') !== 'non', raison: e.getAttribute('title') || '' })));
          await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-menu.png`) });
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
          if (carte) { const deLigne = menuLigne.map((x) => x.cle + (x.permis ? '' : ' (refusé)')); dit(carte.cle === ligne && carte.gestes.join() === deLigne.join(), `${vue} G0 : la carte et la ligne du même article portent les mêmes gestes`, JSON.stringify({ carte, ligne, deLigne })); }
          for (const g of GESTES) dit(menuLigne.some((x) => x.cle === g), `${vue} G1 : le « ⋯ » de la ligne porte « ${g} »`, JSON.stringify(menuLigne.map((x) => x.cle)));
          // La même ligne, cochée seule, et « Choisir une action » sur ce qui est coché.
          await pg.locator(`tr[data-tt-ligne="${ligne}"] input[type=checkbox]`).first().check({ timeout: 5000 }).catch(() => {});
          await pg.waitForTimeout(500);
          // La barre de sélection : les actions directes (boutons) et « Plus » (menu) — `jugerPour` sur la seule ligne cochée.
          const lireBulk = () => pg.evaluate(() => {
            const r = {};
            for (const e of document.querySelectorAll('[data-tt-barre-sel] [data-tt-action-directe], .n-tt-pop-liste [data-tt-action-directe]')) {
              if (!e.getClientRects().length) continue;
              const lib = e.querySelector('.n-tt-choix-libelle') ? e.querySelector('.n-tt-choix-libelle').firstChild.textContent : (e.querySelector('.n-bouton-libelle') || e).textContent;
              r[e.getAttribute('data-tt-action-directe')] = { permis: e.getAttribute('aria-disabled') !== 'true' && !e.disabled, libelle: lib };
            }
            return r;
          });
          const bulk = await lireBulk();
          const plus = pg.locator('[data-tt-action-bas]').filter({ visible: true }).first();
          if (await plus.count()) { await plus.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500); Object.assign(bulk, await lireBulk()); }
          await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-selection.png`) });
          dit(Object.keys(bulk).length > 0, `${vue} : « Choisir une action » sur la ligne cochée se lit`, JSON.stringify(Object.keys(bulk)));
          for (const x of menuLigne) {
            const b = bulk[x.cle];
            if (!b) { dit(false, `${vue} G1/G2 : « ${x.cle} » existe aussi dans « Choisir une action »`); continue; }
            dit(nu(b.libelle).replace(/ · \d+$/, '').replace(/…$/, '') === nu(x.libelle).replace(/…$/, ''), `${vue} G1 : « ${x.cle} » porte le même nom (« ${nu(x.libelle)} »)`, `${nu(b.libelle)} ≠ ${nu(x.libelle)}`);
            dit(b.permis === x.permis, `${vue} G2 : « ${x.cle} » ${x.permis ? 'permis' : 'refusé'} comme la sélection de cette ligne`, `ligne ${x.permis} · sélection ${b.permis}`);
            if (!x.permis) dit(!!nu(x.raison), `${vue} G2 : « ${x.cle} » refusé dit sa raison (« ${nu(x.raison).slice(0, 60)} »)`);
          }
        } else {
          // G4 d'abord : En ligne (liste) ⇒ l'en-tête du tri ; Brouillons vide ⇒ pas d'en-tête.
          const tri = async () => pg.evaluate(() => [...document.querySelectorAll('[data-ad-v4-tri]')].some((e) => e.getClientRects().length));
          dit(await tri(), `${vue} G4 : « En ligne » (une liste) a son en-tête de tri`);
          await pg.locator('[data-eg-segment="apublier"]').filter({ visible: true }).first().click({ timeout: 8000 });
          await pg.waitForTimeout(1200);
          const vide = await pg.evaluate(() => [...document.querySelectorAll('.n-vide')].some((e) => e.getClientRects().length));
          await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-brouillons.png`) });
          dit(vide && !(await tri()), `${vue} G4 : « Brouillons » vide n'a pas d'en-tête de tri`, `vide=${vide}`);
          await pg.locator('[data-eg-segment="enligne"]').filter({ visible: true }).first().click({ timeout: 8000 });
          await pg.waitForTimeout(1000);
          // ⚠️⚠️ (24 déc., nav « comme Boursorama » — DÉCISION PRODUIT OUVERTE) G3 : atteindre « Modifier les articles » (modifier en
          // masse) au téléphone. Avant, le « ⋯ » de l'ÉCRAN (`data-v4-rond="menu"`) ouvrait la feuille des gestes (`data-ad-v4-geste`).
          // Dans un espace de site, ce rond est RETIRÉ (Julien : « pas de second rond ») ; le « ⋯ » de l'ESPACE (`data-esp-plus`) ne porte
          // que Comptes · Réglages · Modifier la barre · Menu, et la pilule « Actions » (`data-eg-actions`) n'est pas montée non plus.
          // ⇒ « Modifier les articles » n'a PLUS AUCUNE ENTRÉE dans l'espace Vinted au 390. Où la poser (dans le « ⋯ » de l'espace ? une
          // pilule d'écran ? un 2e rond ?) est une décision de Julien : le banc NE DEVINE PAS. Il essaie toutes les entrées utilisateur
          // possibles ; s'il la trouve, il juge la pilule comme avant ; sinon il RESTE ROUGE en nommant le trou (il repassera vert dès
          // qu'une entrée est posée). Jamais le raccourci `vrm:v4-plus` (ce serait masquer le trou par un geste qu'aucun bouton ne fait).
          const ouvrirModifierMasse = async () => {
            const voir = () => pg.locator('[data-ad-v4-geste="modifier"]:visible').first();
            if (await voir().count()) { await voir().click({ timeout: 6000 }).catch(() => {}); return true; }
            // 1) l'ancien rond de l'écran (hors espace, il existe encore) ;
            for (const porte of ['[data-v4-rond="menu"]:visible', '[data-esp-plus]:visible', '[data-eg-actions]:visible']) {
              const l = pg.locator(porte).first();
              if (await l.count()) { await l.click({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(700);
                if (await voir().count()) { await voir().click({ timeout: 6000 }).catch(() => {}); return true; }
                await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300); }
            }
            return false;
          };
          const atteinte = await ouvrirModifierMasse();
          await pg.waitForSelector('[data-ad-v4-sel]', { timeout: 8000 }).catch(() => {});
          await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-modifier-masse.png`) });
          if (!atteinte || !(await pg.locator('[data-ad-v4-sel]').count())) {
            dit(false, `${vue} G3 : « Modifier les articles » (modifier en masse) a une ENTRÉE utilisateur dans l'espace Vinted au 390 — BLOQUÉ-DÉCISION : le rond « ⋯ » de l'écran est retiré en espace, le « ⋯ » de l'espace et la pilule « Actions » ne la portent pas ; où la poser est une décision de Julien (ce banc repasse vert dès qu'une entrée est posée)`, JSON.stringify({ atteinte }));
          } else {
            await pg.waitForTimeout(1000);
            const avant = await pg.evaluate(() => { const p = document.querySelector('[data-ad-v4-sel-tout]'); const b = document.querySelector('[data-eg-lancer]'); return { dit: p ? p.getAttribute('data-ad-v4-sel-tout') : null, n: b ? b.getAttribute('data-eg-n') : null }; });
            await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-pilule.png`) });
            dit(avant.dit === 'tout' && avant.n === '0', `${vue} G3 : rien de coché ⇒ la pilule dit « tout »`, JSON.stringify(avant));
            await pg.locator('[data-ad-v4-sel] [data-eg-tout]').first().click({ timeout: 8000 });
            await pg.waitForTimeout(700);
            const apres = await pg.evaluate(() => { const p = document.querySelector('[data-ad-v4-sel-tout]'); const b = document.querySelector('[data-eg-lancer]'); return { dit: p ? p.getAttribute('data-ad-v4-sel-tout') : null, n: Number(b ? b.getAttribute('data-eg-n') : -1) }; });
            await pg.screenshot({ path: path.join(CAPT, `annonces-gestes-ligne-${vue}-pilule-tout.png`) });
            dit(apres.dit === 'rien' && apres.n > 1, `${vue} G3 : un toucher coche tout (${apres.n}) et la pilule dit « rien »`, JSON.stringify(apres));
          }
        }
        dit(!o.erreurs.length, `${vue} : aucune erreur de page`, o.erreurs.join(' | '));
      } catch (e) { dit(false, `${vue} s'exécute`, String(e.message || e).slice(0, 240)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
