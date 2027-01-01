// ════════════════════════════════════════════════════════════════════════════
//  ANNONCES : « NOUVEL ARTICLE », UN NOM, DEUX TOUCHERS, AUCUNE INVITATION À ÉCRIRE LE N° (12 déc., lot annonces)
//  Parcours d'un vendeur sur la base de démonstration INVENTÉE (`_base-demo-v4`, 214 annonces, rien de réel), la VRAIE app
//  (`dist`). Constats avant le lot : au téléphone, créer un article = « ⋯ » puis « Préparer des photos » (4e rangée) ; à
//  l'ordinateur « Publier un article » ; la feuille s'appelait « Préparer mes photos » et finissait en « Réserver le N° » —
//  trois noms pour un geste ; après la réservation, « Note ce N° sur l'article » (décision du 11 déc. : aucune invitation à
//  écrire un N°) ; « Brouillons » vide = « Rien à publier. » sans geste ; le « ⋯ » d'une ligne du tableau avait deux entrées
//  (« Ouvrir la fiche », « Toute la fiche ») qui ouvraient la MÊME fiche.
//  On juge par attributs et par égalité de textes rendus (jamais un libellé écrit dans le banc) :
//    N1 · 390 : (21 déc.) « Nouvel article » en vue dans la tête (`data-v4-rond="nouvel"`), un toucher ; plus dans le « ⋯ » ;
//    N2 · la feuille ouverte (`data-ea-creer`) porte le MÊME nom que l'entrée qui l'ouvre (390 : la rangée ; 1512 : le bouton) ;
//    N3 · « Brouillons » vide : l'état vide porte un geste (`data-eg-vide-nouveau`) qui ouvre la même feuille ;
//    N4 · 1512 : dans le « ⋯ » d'une ligne, une seule entrée ouvre la fiche de l'article.
//  (La phrase « Note ce N° » est jugée par `scripts/audit-numeros-sans-suggestion.cjs`, rouge sur l'ancien texte.)
//    node scripts/bancs/annonces-nouvel-article.cjs   (BANC_DIST=<dist> · VUES=390-sombre,… · BANC_CAPTURES=<dossier>)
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

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };
const texte = (e) => (e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '');

// Le titre de la feuille de création ouverte (le titre d'une feuille = son en-tête).
const titreFeuille = () => {
  const f = [...document.querySelectorAll('[data-ea-creer]')].find((e) => e.getClientRects().length);
  if (!f) return null;
  const d = f.closest('[role=dialog]') || f;
  const h = d.querySelector('h1,h2,h3,[class*="titre"]');
  return h ? (h.innerText || '').replace(/\s+/g, ' ').trim() : '';
};
const fermerFeuilles = async (pg) => { for (let i = 0; i < 3; i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(250); } };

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
        // ── N1 / N2 : l'entrée de la création et la feuille qu'elle ouvre ──
        let entree = '';
        if (tel) {
          // (21 déc., nouvel-article — Julien : « les trois petits points, j'aime pas ») N1 : « Nouvel article » EN VUE dans la tête
          // (un toucher), et PLUS dans le « ⋯ ». Le code d'avant (la création dans le « ⋯ ») rougit ici.
          // (23 déc., créer-une-annonce — Julien : « je vois pas où est l'endroit pour publier ») Un VRAI bouton, son nom ENTIER
          // (« Créer une nouvelle annonce », jamais tronqué), dans le premier écran — plus un rond sans texte.
          // ⚠️ (24 déc., nav « comme Boursorama ») Annonces est un ONGLET de l'espace Vinted : la tête n'a plus le rond « ⋯ » de l'écran
          // (`data-v4-rond="menu"`), mais le « ⋯ » de l'ESPACE (`data-esp-plus`, ses pages/réglages/Menu). On vérifie que la création n'est
          // PAS dans ce « ⋯ » non plus (elle est le bouton en vue de l'écran). Le code d'avant (création dans un « ⋯ ») rougit toujours.
          const enVue = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-na-creer="annonces"][data-eg-publier]')].find((e) => e.getClientRects().length);
            if (!b) return null; const q = b.getBoundingClientRect(); const t = (b.innerText || '').replace(/\s+/g, ' ').trim();
            const coupe = [...b.querySelectorAll('*')].concat([b]).some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible');
            return q.top >= 0 && q.bottom <= innerHeight && t.length > 10 && !coupe ? { texte: t, w: Math.round(q.width), h: Math.round(q.height) } : null; });
          const pts = pg.locator('[data-esp-plus]').first();
          if (await pts.count()) { await pts.click({ timeout: 8000 }); await pg.waitForTimeout(900); }
          const dansPoints = await pg.evaluate(() => [...document.querySelectorAll('[data-eg-publier]')].filter((e) => e.getClientRects().length && e.closest('[role=dialog], .n-feuille, [data-n-feuille]')).length);
          await pg.screenshot({ path: path.join(CAPT, `annonces-nouvel-article-${vue}-plus.png`) });
          await fermerFeuilles(pg);
          dit(!!enVue && enVue.h >= 44 && dansPoints === 0, `${vue} N1 : « Créer une nouvelle annonce » en vue (bouton nommé, entier, ≥ 44 px, 1 toucher), absent du « ⋯ » de l'espace`, JSON.stringify({ enVue, dansPoints }));
          entree = enVue ? enVue.texte : '';
          await pg.locator('[data-na-creer="annonces"]').filter({ visible: true }).first().click({ timeout: 8000 });
        } else {
          entree = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-eg-publier]')].find((e) => e.getClientRects().length); return b ? (b.innerText || '').replace(/\s+/g, ' ').trim() : null; });
          await pg.locator('[data-eg-publier]').filter({ visible: true }).first().click({ timeout: 8000 });
        }
        await pg.waitForSelector('[data-ea-creer]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(700);
        const titre = await pg.evaluate(titreFeuille);
        await pg.screenshot({ path: path.join(CAPT, `annonces-nouvel-article-${vue}-feuille.png`) });
        dit(!!entree && titre === entree, `${vue} N2 : la feuille ouverte porte le nom de l'entrée (« ${entree} » = « ${titre} »)`, `${entree} ≠ ${titre}`);
        await fermerFeuilles(pg);
        // ── N3 : « Brouillons » vide ──
        const seg = pg.locator('[data-eg-segment="apublier"]').filter({ visible: true }).first();
        if (await seg.count()) {
          await seg.click({ timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(1200);
          const vide = await pg.evaluate(() => { const v = [...document.querySelectorAll('.n-vide')].find((e) => e.getClientRects().length); return { vide: !!v, geste: !!(v && v.querySelector('[data-eg-vide-nouveau]')) }; });
          await pg.screenshot({ path: path.join(CAPT, `annonces-nouvel-article-${vue}-brouillons.png`) });
          if (vide.vide) {
            dit(vide.geste, `${vue} N3 : « Brouillons » vide porte le geste de création`, JSON.stringify(vide));
            if (vide.geste) {
              await pg.locator('.n-vide [data-eg-vide-nouveau]').first().click({ timeout: 8000 });
              await pg.waitForSelector('[data-ea-creer]', { timeout: 10000 }).catch(() => {});
              await pg.waitForTimeout(600);
              dit(await pg.evaluate(titreFeuille) === entree, `${vue} N3 : ce geste ouvre la même feuille`);
              await fermerFeuilles(pg);
            }
          } else console.log(`   (${vue} : « Brouillons » n'est pas vide sur ce gabarit — N3 non jugé ici)`);
        } else console.log(`   (${vue} : pas de segment « Brouillons » sur ce gabarit — N3 non jugé ici)`);
        // ── N4 : le « ⋯ » d'une ligne, à l'ordinateur ──
        if (!tel) {
          await pg.goto(`http://localhost:${P.PORT}/?tab=annonces`).catch(() => {});
          await pg.waitForSelector('[data-tt-plus]', { timeout: 30000 }).catch(() => {});
          await pg.waitForTimeout(2000);
          const cles = await pg.evaluate(async () => {
            const b = [...document.querySelectorAll('[data-tt-plus]')].find((e) => e.getClientRects().length); if (!b) return null;
            // (27 déc., CI chargée : [] à 400 ms) l'état — le menu peint, deux fois le même —, 10 s au plus ; jamais là ⇒ rouge.
            const lire = () => [...document.querySelectorAll('[data-tt-plus-choix]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-tt-plus-choix'));
            let c = [];
            // Un toucher pris pendant que la liste se redessine referme le menu : comme lui, on retouche (3 fois au plus, 5 s chacune).
            for (let k = 0; k < 3 && !c.length; k++) { const b2 = [...document.querySelectorAll('[data-tt-plus]')].find((e) => e.getClientRects().length && !e.closest('[inert], [aria-hidden="true"]')); if (!b2) { await new Promise((r) => setTimeout(r, 1500)); continue; }
              b2.click(); for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 250)); const x = lire(); if (x.length && x.join() === c.join()) break; c = x; } }
            b.click(); return c;
          });
          dit(Array.isArray(cles) && cles.length > 0, `${vue} N4 : le « ⋯ » d'une ligne s'ouvre`, JSON.stringify(cles));
          let versFiche = 0; const vues = [];
          for (const cle of cles || []) {
            // (30 déc., CI : « 0 », mesuré ici 2 entrées sur 8 avec le menu FERMÉ 10 s après le toucher) Un toucher pris pendant que la liste se
            // redessine referme le menu, comme au premier bloc : on retouche tant que l'entrée n'est pas MONTRÉE (3 fois au plus, 5 s chacune).
            // Jamais un toucher sur un menu déjà ouvert (il le fermerait). L'assertion (une seule entrée ouvre la fiche) est inchangée.
            // (1er janv. 2027, CI : « 0 » encore) Le menu pouvait se refermer ENTRE « montrée » et le toucher (un délai fixe de 400 ms les séparait) : le clic
            // attendait alors 15 s un menu fermé, sans le rouvrir. Le signal est le toucher REÇU par l'entrée : rouvrir, toucher, jusqu'à ce qu'il le soit (45 s au plus).
            const entree = pg.locator(`[data-tt-plus-choix="${cle}"]`).filter({ visible: true });
            let touchee = false, eteinte = false;
            for (const t0 = Date.now(); !touchee && Date.now() - t0 < 45000;) {
              if (!await entree.count()) {
                await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-tt-plus]')].find((e) => e.getClientRects().length && !e.closest('[inert], [aria-hidden="true"]')); if (b) b.click(); });
                await entree.first().waitFor({ timeout: 5000 }).catch(() => {});
              }
              // Une entrée ÉTEINTE (geste qui demande l'extension, absente ici) ne reçoit aucun toucher : elle n'ouvre pas la fiche, c'est su.
              if (await entree.first().getAttribute('data-tt-plus-permis', { timeout: 500 }).catch(() => null) === 'non') { eteinte = true; break; }
              touchee = await entree.first().click({ timeout: 2000 }).then(() => true, () => false);
            }
            if (eteinte) { vues.push(cle + ' éteinte'); continue; }
            if (!touchee) dit(false, `${vue} N4 : l'entrée « ${cle} » se touche`, 'menu refermé à chaque essai pendant 45 s');
            // (robustesse CI lent) on ATTEND vraiment que la fiche s'ouvre (jusqu'à 4 s) au lieu d'un délai fixe de 1,5 s :
            // sur le runner lent, le rendu de la fiche dépassait 1,5 s ⇒ le banc voyait « 0 ». L'assertion (une seule entrée
            // ouvre la fiche) est inchangée : une entrée qui N'ouvre PAS la fiche rend `false` au bout du délai, comme avant.
            // (27 déc., mesuré : la fiche, chargée à la demande, arrive en plus de 4 s sur une machine à 3 bancs) 15 s au plus ; une AUTRE feuille ouverte
            // à la place (prix mini, prix d'achat, relier…) répond tout de suite « pas la fiche », jugée 1,5 s après elle.
            const estFiche = () => [...document.querySelectorAll('[data-fd-actions-ouvrir], [data-fd-v4-plus]')].some((e) => e.getClientRects().length);
            await pg.waitForFunction(() => [...document.querySelectorAll('[data-fd-actions-ouvrir], [data-fd-v4-plus], [role="dialog"]')].some((e) => e.getClientRects().length), null, { timeout: 15000, polling: 120 }).catch(() => {});
            const fiche = await pg.waitForFunction(estFiche, null, { timeout: cle === 'fiche' ? 15000 : 1500, polling: 120 }).then(() => true).catch(() => false);
            vues.push(cle + (fiche ? '→fiche' : ''));
            if (fiche) versFiche++;
            if (cle === (cles || [])[0]) await pg.screenshot({ path: path.join(CAPT, `annonces-nouvel-article-${vue}-ligne.png`) });
            await fermerFeuilles(pg);
            await pg.goto(`http://localhost:${P.PORT}/?tab=annonces`).catch(() => {});
            await pg.waitForSelector('[data-tt-plus]', { timeout: 30000 }).catch(() => {});
            await pg.waitForTimeout(1200);
          }
          dit(versFiche === 1, `${vue} N4 : une seule entrée du « ⋯ » d'une ligne ouvre la fiche (${versFiche})`, vues.join(', '));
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
