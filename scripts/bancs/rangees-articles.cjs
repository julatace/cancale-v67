// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES CASES DES ARTICLES COMME KOPS » (18 déc.) — Julien, capture de la page Achats de Kops à l'ordinateur : « je veux que
//  tu fasses le même visuel plutôt pour les cases avec les articles, pas le reste ».
//
//    node scripts/bancs/rangees-articles.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · VUES=1512-sombre,1512-clair,390-sombre)
//
//  Vrai `dist/`, base de démonstration INVENTÉE (`_base-demo-v4`, UN compte). Jugé par les attributs et les boîtes, jamais un libellé :
//    A1 · Achats (1512), « En livraison » et « Vente finalisée » : la rangée unique du 30 déc. (`[data-ra]`) — une par achat, ni tableau ni
//         carte par point ; photo de 56 px (31 déc., « trois lignes qui respirent », 86 px, docs/passation/2026-12-31-relier-achats.md), titre sur UNE ligne, taille et date entières, état écrit, tout aligné d'une rangée à l'autre ;
//    A2 · Ventes (1512, le tableau de travail) : le titre sur une ligne, la date par `data-tt-quand` sur « En route » (31 déc., v19-onglets :
//         sur « À envoyer » la date de vente est repliée d'office, c'est la date LIMITE qui est écrite), AUCUN point relais (13 déc.) ;
//    A3 · Annonces (1512) : le titre sur une ligne (jugé quand la base en montre) ;
//    B1 · Achats au téléphone (390), « En livraison » : la même rangée, mêmes règles ;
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

// Les rangées d'une liste d'Achats : ce qui est peint, en boîtes et en attributs.
const LIRE_RANGEES = (sel) => {
  const vu = (e) => e.getClientRects().length > 0, b = (e) => { const r = e.getBoundingClientRect(); return { g: Math.round(r.left), d: Math.round(r.right), h: Math.round(r.height) }; };
  const L = [...document.querySelectorAll(sel)].filter(vu), R = L.flatMap((l) => [...l.querySelectorAll('[data-ra]')]).filter(vu);
  return { enfants: L.reduce((n, l) => n + [...l.children].filter(vu).length, 0), autres: L.reduce((n, l) => n + l.querySelectorAll('[role="table"], [data-av-tt-tete], [data-av-arrivee]').length, 0),
    rangs: R.map((r) => { const ph = r.querySelector('[data-ra-photo]'), ti = [...r.querySelectorAll('.ra-titre')], ta = [...r.querySelectorAll('.ra-taille')], da = r.querySelector('.ra-date'), et = r.querySelector('[data-ra-etat]'), B = b(r);
      return { cle: r.getAttribute('data-av-tuile'), g: B.g, d: B.d, photo: ph ? b(ph) : null, titreG: ti[0] ? b(ti[0]).g : null, titre: ti.length ? Math.max(...ti.map((x) => b(x).h)) : 99, texte: ti.every((x) => x.textContent.trim()),
        coupe: [...ta, ...(da ? [da] : [])].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline' || b(x).d > B.d + 1), date: da ? b(da).d : null, etat: et ? et.textContent.trim() : '', etatD: et ? b(et).d : null }; }) };
};
const memes = (l) => new Set(l.filter((x) => x != null)).size <= 1;
let dire = () => {};
function jugerRangees(L, nom) {
  const R = L.rangs;
  dire(R.length > 0 && new Set(R.map((x) => x.cle)).size === R.length && L.enfants === R.length && L.autres === 0, `${nom} : une rangée par achat, ni tableau ni carte (${R.length} rangées, ${L.enfants} blocs, ${L.autres} autres)`);
  dire(R.length > 0 && R.every((x) => x.texte && x.titre <= 22), `${nom} : le titre sur une ligne (max ${Math.max(0, ...R.map((x) => x.titre))} px)`);
  dire(R.length > 0 && R.every((x) => x.photo && x.photo.h === 56 && x.photo.d - x.photo.g === 56), `${nom} : la photo de 56 px sur chaque rangée`);
  dire(R.length > 0 && R.every((x) => !x.coupe), `${nom} : la taille et la date jamais coupées (${R.filter((x) => x.coupe).length} coupées)`);
  dire(R.length > 0 && R.every((x) => x.etat), `${nom} : l’état écrit sur chaque rangée (${R.filter((x) => !x.etat).length} sans)`);
  dire(R.length > 0 && R.some((x) => x.date != null) && [R.map((x) => x.g), R.map((x) => x.d), R.map((x) => x.titreG), R.map((x) => x.date), R.map((x) => x.etatD)].every(memes), `${nom} : titres, dates et états alignés d’une rangée à l’autre`);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  let defauts = 0;
  dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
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
        // (30 déc., Julien : « un design pour tout, et arrête de le changer », « un colis par ligne, toutes les informations sur cette ligne » —
        // docs/passation/2026-12-30-achats-une-rangee.md) la rangée unique d'Achats (`[data-ra]`), à l'ordinateur aussi : plus de tableau à
        // colonnes, plus de carte par point, plus de prix (il est dans la fiche). « En livraison » puis « Vente finalisée » se jugent pareil.
        for (const [onglet, listes] of [['route', '[data-av3-liste="route"]'], ['termines', '[data-av3-liste="finalises"], [data-av3-liste="probables"]']]) {
          for (let essai = 0; essai < 3 && !(await o.pg.$(listes)); essai++) {
            await o.pg.locator(`[data-av3-tuile="${onglet}"]:visible`).first().click({ timeout: 20000 }).catch(() => {});
            await o.pg.waitForSelector(listes, { timeout: 15000 }).catch(() => {});
          }
          await o.pg.waitForTimeout(1200);
          await photo(o, `rangees-achats-${onglet}-${vue}`);
          jugerRangees(await o.pg.evaluate(LIRE_RANGEES, listes), `${vue} · A1 Achats « ${onglet} »`);
        }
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
            limites: lignes.filter((l) => l.querySelector('[data-tt-col="limite"]')).length,
            point: document.querySelectorAll('[data-vn="ventes"] [data-av-relais], [data-vn="ventes"] [data-vr-relais]').length,
            prixLus: lignes.filter((l) => { const c = l.querySelector('[data-tt-col="prix"]'); return c && /\d/.test(c.textContent); }).length,
            numsLus: lignes.filter((l) => l.querySelector('[data-tt-col="numero"] .n-plaque')).length };
        });
        dire(V.n > 0 && V.hMax <= 22, `${vue} · A2 Ventes : le titre sur une ligne (${V.n} rangées, max ${V.hMax} px)`);
        dire(V.n > 0 && V.limites === V.n, `${vue} · A2 « À envoyer » : la date limite a sa case sur chaque rangée (${V.limites}/${V.n})`);
        // Le reste de la ligne n'est pas perdu (18 déc. : un commentaire collé au milieu de l'objet de la ligne avait effacé N°, prix, date).
        dire(V.prixLus > 0 && V.numsLus > 0, `${vue} · A2 le N° et le prix de chaque vente restent écrits (${V.numsLus} N°, ${V.prixLus} prix sur ${V.n})`);
        dire(V.point === 0, `${vue} · A2 aucun point relais sur une vente (${V.point})`);
        const cv = await sansCompte(o);
        { await o.pg.locator('.vrm-main [role="radio"]').filter({ hasText: /En route/ }).filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
          const lire = () => [...document.querySelectorAll('[data-tt-tableau] [data-tt-ligne]')].filter((r) => r.getClientRects().length).map((l) => { const c = l.querySelector('[data-tt-col="date"]'); return !c ? 'sans' : c.querySelector('[data-tt-quand]') ? 'quand' : /^—$/.test(c.textContent.trim()) ? 'vide' : 'autre'; });
          await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-tt-tableau] [data-tt-ligne] [data-tt-col="date"]')].some((r) => r.getClientRects().length), null, { timeout: 15000 }).catch(() => {});
          await photo(o, `rangees-ventes-route-${vue}`);
          const D = await o.pg.evaluate(lire);
          dire(D.length > 0 && D.every((d) => d === 'quand' || d === 'vide') && D.includes('quand'), `${vue} · A2 « En route » : la date de vente écrite comme un moment, « — » si pas sue (${D.length} : ${[...new Set(D)].join(',')})`); }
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
        const RANG = '[data-av3-liste="route"]';
        for (let essai = 0; essai < 3 && !(await o.pg.$(RANG)); essai++) {
          await o.pg.locator('[data-av3-tuile="route"]:visible').first().click({ timeout: 8000 }).catch(() => {});
          await o.pg.waitForSelector(RANG, { timeout: 5000 }).catch(() => {});
        }
        await o.pg.waitForTimeout(800);
        await photo(o, `rangees-achats-${vue}`);
        jugerRangees(await o.pg.evaluate(LIRE_RANGEES, RANG), `${vue} · B1 Achats « route »`);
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
