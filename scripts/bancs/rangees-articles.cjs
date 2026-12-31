// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES CASES DES ARTICLES COMME KOPS » (18 déc.) — Julien, capture de la page Achats de Kops à l'ordinateur : « je veux que
//  tu fasses le même visuel plutôt pour les cases avec les articles, pas le reste ».
//
//    node scripts/bancs/rangees-articles.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · VUES=1512-sombre,1512-clair,390-sombre)
//
//  Vrai `dist/`, base de démonstration INVENTÉE (`_base-demo-v4`, UN compte). Jugé par les attributs et les boîtes, jamais un libellé :
//    A1 · Achats « Liste » (1512) : les colonnes de Kops, dans l'ordre — Article · Transporteur · Point relais · Statut · Commandé le
//         (plus de colonne Prix : le prix est SOUS le titre, `data-tt-prix-article`) ; chaque cellule alignée sur son en-tête ; le titre
//         sur UNE ligne ; le moment écrit par `data-tt-quand` ;
//    A2 · Ventes (1512, le tableau de travail) : le titre sur une ligne, la date par `data-tt-quand`, AUCUN point relais (13 déc.) ;
//    A3 · Annonces (1512) : le titre sur une ligne (jugé quand la base en montre) ;
//    B1 · Achats au téléphone (390) : sous le titre de chaque achat en route, la ligne `data-tt-meta` porte le prix ;
//    C  · partout : UN seul compte ⇒ le compte ne s'écrit sur AUCUNE rangée (la même phrase sur chaque ligne, CLAUDE.md §7).
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '1512-sombre,1512-clair,390-sombre').split(',').filter(Boolean);
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  let defauts = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  const base = `${process.env.BANC_URL || `http://localhost:${P.PORT}`}`;
  const aller = async (o, tab) => { await o.pg.goto(`${base}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg); await o.pg.waitForTimeout(2500); };
  const photo = async (o, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
  const sansCompte = (o) => o.pg.evaluate(() => document.querySelectorAll('[data-tt-compte-article]').length);
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      const tel = W < 1024;
      const o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, ...(tel ? { dsf: 2, contexte: { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 } } : {}),
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }), ...(tel ? {} : { vrm_achats_rangees: 'liste' }) } });
      if (!tel) {
        // ── A1 · Achats « Liste »
        await aller(o, 'achats');
        // (20 déc., suite-trains) Achats aux six onglets (19 déc.) : tant que les colis ne sont pas lus, « À retirer » montre SON
        // attente (au plus 15 s, `data-av-attente`) ; lus, la règle choisit l'onglet. Les colonnes se jugent sur l'écran posé.
        await o.pg.waitForFunction(() => !document.querySelector('[data-av-attente]'), null, { timeout: 25000 }).catch(() => {});
        // (26 déc., refonte de l'ordinateur — le dessin validé par Julien) « En livraison » et « À retirer » se rangent PAR POINT, en cartes ; le
        // tableau des articles (20 déc. : « laisse en liste tout le temps ») reste celui des achats TERMINÉS : c'est là que ses colonnes se jugent.
        const parPoint = await (async () => { await o.pg.locator('[data-av3-tuile="route"]:visible').first().click({ timeout: 20000 }).catch(() => {}); await o.pg.waitForSelector('.av3 [data-av3-liste="route"]', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(900);
          // (29 déc., Julien : « fais le design pour ceux qui sont en livraison… tu peux faire beaucoup mieux ») « En chemin » : UNE
          // rangée-frise PAR COLIS (`[data-av-ch-rangee]`, src/natif/ecrans/AchatsV3.jsx `RangeeChemin`) ; les cartes par point restent à
          // « À retirer ». Toujours pas de tableau ici : chaque colis visible a SA rangée, aucune carte par point n'en cache.
          return o.pg.evaluate(() => { const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length); const R = vis('.av3 [data-av3-liste="route"] [data-av-ch-rangee][data-av-tuile]');
            return { rangees: R.length, uniques: new Set(R.map((e) => e.getAttribute('data-av-tuile'))).size, cartes: vis('.av3 [data-av3-liste="route"] [data-av-arrivee]').length, tableau: document.querySelectorAll('[data-av-tt-tete]').length }; }); })();
        dire(parPoint.rangees >= 1 && parPoint.uniques === parPoint.rangees && parPoint.cartes === 0 && parPoint.tableau === 0, `${vue} · A1 « En livraison » : une rangée-frise par colis, ni carte par point ni tableau (${JSON.stringify(parPoint)})`);
        for (let essai = 0; essai < 3 && !(await o.pg.$('[data-av-tt-tete]')); essai++) {
          await o.pg.locator('[data-av3-tuile="termines"]:visible').first().click({ timeout: 20000 }).catch(() => {});
          await o.pg.waitForSelector('[data-av-tt-tete]', { timeout: 10000 }).catch(() => {});
        }
        await o.pg.waitForTimeout(1200);
        await photo(o, `rangees-achats-${vue}`);
        const A = await o.pg.evaluate(() => {
          const tete = document.querySelector('[data-av-tt-tete]');
          if (!tete) return null;
          const cols = [...tete.children].map((c) => (String(c.className).match(/av3-tt-(article|prix|transp|point|date|etat)\b/) || [])[1] || '?');
          const bord = (el) => { const r = el.getBoundingClientRect(); return { g: Math.round(r.left), d: Math.round(r.right) }; };
          const tb = [...tete.children].map(bord);
          const rangs = [...document.querySelectorAll('[data-av-tt-rangee]')].filter((r) => r.getClientRects().length);
          return { cols, n: rangs.length, rangs: rangs.map((r) => {
            const cells = [...r.children].map(bord);
            const titre = r.querySelector('.av3-tt-titre');
            const meta = r.querySelector('[data-tt-meta]');
            return { prix: /€/.test(r.getAttribute('aria-label') || ''), prixArticle: !!(meta && meta.querySelector('[data-tt-prix-article]')),
              aligne: cells.length === tb.length && cells.every((c, i) => Math.abs(c.g - tb[i].g) <= 1 && Math.abs(c.d - tb[i].d) <= 1),
              hTitre: titre ? Math.round(titre.getBoundingClientRect().height) : 99, quand: !!r.querySelector('[data-tt-quand]') }; }) };
        });
        dire(!!A && A.cols.join(',') === 'article,transp,point,etat,date', `${vue} · A1 Achats : colonnes Article · Transporteur · Point · Statut · Commandé le (${A ? A.cols.join(',') : 'aucun tableau'})`);
        dire(!!A && A.n > 0 && A.rangs.every((x) => !x.prix || x.prixArticle), `${vue} · A1 le prix sous le titre de chaque achat (${A ? A.rangs.filter((x) => x.prix && !x.prixArticle).length : '—'} sans, sur ${A ? A.n : 0})`);
        dire(!!A && A.n > 0 && A.rangs.every((x) => x.aligne), `${vue} · A1 chaque cellule alignée sur son en-tête (${A ? A.rangs.filter((x) => !x.aligne).length : '—'} rangées décalées)`);
        dire(!!A && A.n > 0 && A.rangs.every((x) => x.hTitre <= 22), `${vue} · A1 le titre sur une ligne (max ${A ? Math.max(0, ...A.rangs.map((x) => x.hTitre)) : '—'} px)`);
        dire(!!A && A.rangs.some((x) => x.quand), `${vue} · A1 « Commandé le » écrit comme un moment (data-tt-quand)`);
        const ca = await sansCompte(o);
        dire(ca === 0, `${vue} · C Achats : un seul compte ⇒ aucun compte écrit sur les rangées (${ca})`);
        // ── A2 · Ventes
        await aller(o, 'ventes');
        // (27 déc.) les rangées PEINTES, 20 s au plus (0 rangée à 2,5 s sur une machine chargée) — jamais là ⇒ rouge (§6.5).
        await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-tt-tableau] [data-tt-ligne]')].some((r) => r.getClientRects().length), null, { timeout: 20000 }).catch(() => {});
        await photo(o, `rangees-ventes-${vue}`);
        const V = await o.pg.evaluate(() => {
          const lignes = [...document.querySelectorAll('[data-tt-tableau] [data-tt-ligne]')].filter((r) => r.getClientRects().length);
          return { n: lignes.length, hMax: Math.max(0, ...lignes.map((l) => { const t = l.querySelector('.n-tt-article-titre'); return t ? Math.round(t.getBoundingClientRect().height) : 99; })),
            dates: lignes.map((l) => { const c = l.querySelector('[data-tt-col="date"]'); return !c ? 'sans' : c.querySelector('[data-tt-quand]') ? 'quand' : /^—$/.test(c.textContent.trim()) ? 'vide' : 'autre'; }),
            point: document.querySelectorAll('[data-vn="ventes"] [data-av-relais], [data-vn="ventes"] [data-vr-relais]').length,
            prixLus: lignes.filter((l) => { const c = l.querySelector('[data-tt-col="prix"]'); return c && /\d/.test(c.textContent); }).length,
            numsLus: lignes.filter((l) => l.querySelector('[data-tt-col="numero"] .n-plaque')).length };
        });
        dire(V.n > 0 && V.hMax <= 22, `${vue} · A2 Ventes : le titre sur une ligne (${V.n} rangées, max ${V.hMax} px)`);
        dire(V.n > 0 && V.dates.every((d) => d === 'quand' || d === 'vide'), `${vue} · A2 la date de vente écrite comme un moment, « — » si pas sue (${[...new Set(V.dates)].join(',')})`);
        // Le reste de la ligne n'est pas perdu (18 déc. : un commentaire collé au milieu de l'objet de la ligne avait effacé N°, prix, date).
        dire(V.prixLus > 0 && V.numsLus > 0, `${vue} · A2 le N° et le prix de chaque vente restent écrits (${V.numsLus} N°, ${V.prixLus} prix sur ${V.n})`);
        dire(V.point === 0, `${vue} · A2 aucun point relais sur une vente (${V.point})`);
        const cv = await sansCompte(o);
        dire(cv === 0, `${vue} · C Ventes : un seul compte ⇒ aucun compte écrit (${cv})`);
        // ── A3 · Annonces
        await aller(o, 'annonces'); await photo(o, `rangees-annonces-${vue}`);
        const N = await o.pg.evaluate(() => { const t = [...document.querySelectorAll('[data-tt-tableau] .n-tt-article-titre')].filter((x) => x.getClientRects().length);
          return { n: t.length, hMax: Math.max(0, ...t.map((x) => Math.round(x.getBoundingClientRect().height))) }; });
        if (N.n) dire(N.hMax <= 22, `${vue} · A3 Annonces : le titre sur une ligne (${N.n} rangées, max ${N.hMax} px)`);
        else console.log(`·· ${vue} · A3 Annonces : aucune rangée montrée par la base de démonstration (rien à juger)`);
      } else {
        // ── B1 · Achats au téléphone (les achats EN ROUTE : leur onglet, l'écran posé — six onglets du 19 déc.)
        await aller(o, 'achats');
        await o.pg.waitForFunction(() => !document.querySelector('[data-av-attente]'), null, { timeout: 25000 }).catch(() => {});
        // (29 déc., Julien) « En chemin » en rangées-frises (`.av3-ch-rangee`) : le prix est sur la ligne du titre, à droite (`.av3-ch-tete`).
        const RANG = '.av3-ligne-transport[data-av-tuile], .av3-ch-rangee[data-av-tuile]';
        for (let essai = 0; essai < 3 && !(await o.pg.$(RANG)); essai++) {
          await o.pg.locator('[data-av3-tuile="route"]:visible').first().click({ timeout: 8000 }).catch(() => {});
          await o.pg.waitForSelector(RANG, { timeout: 5000 }).catch(() => {});
        }
        await o.pg.waitForTimeout(800);
        await photo(o, `rangees-achats-${vue}`);
        const T = await o.pg.evaluate(() => [...document.querySelectorAll('.av3-ligne-transport[data-av-tuile], .av3-ch-rangee[data-av-tuile]')].filter((r) => r.getClientRects().length)
          .map((r) => { if (r.matches('.av3-ch-rangee')) { const p = r.querySelectorAll('[data-tt-prix-article]'), t = r.querySelector('.av3-ch-tete'); const e = /\d\s?€|€\s?\d/.test(r.innerText.replace(/[\u202f\u00a0]/g, ' '));
            return { prix: e, meta: p.length === 1 && !!t && t.contains(p[0]) }; }
            return { prix: /\d\s?€|€\s?\d/.test((r.querySelector('.n-v3-ligne-sous') || {}).textContent || ''), meta: !!r.querySelector('[data-tt-meta] [data-tt-prix-article]') }; }));
        dire(T.length > 0 && T.every((x) => !x.prix || x.meta) && T.some((x) => x.meta), `${vue} · B1 Achats : le prix de CHAQUE article une fois, sur sa ligne de titre (${T.filter((x) => x.meta).length}/${T.length})`);
        const ct = await sansCompte(o);
        dire(ct === 0, `${vue} · C Achats (téléphone) : un seul compte ⇒ aucun compte écrit (${ct})`);
        await aller(o, 'ventes'); await photo(o, `rangees-ventes-${vue}`);
        const pv = await o.pg.evaluate(() => document.querySelectorAll('[data-vn-rang] [data-av-relais], [data-vn-route] [data-av-relais]').length);
        dire(pv === 0, `${vue} · B2 Ventes (téléphone) : aucun point relais (${pv})`);
      }
      const errs = (o.erreurs || []).filter((e) => !/favicon|net::ERR|Failed to load resource/i.test(String(e)));
      dire(errs.length === 0, `${vue} · aucune erreur de page (${errs.slice(0, 2).join(' | ')})`);
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { dire(false, 'le banc a planté : ' + (e && e.message)); }
  await nav.close().catch(() => {});
  P.srv.close();
  console.log(defauts ? `\n${defauts} défaut(s).` : '\nTout est vert.');
  process.exit(defauts ? 1 : 0);
})();
