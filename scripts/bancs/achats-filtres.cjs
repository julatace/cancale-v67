// ════════════════════════════════════════════════════════════════════════════
//  BANC — ACHATS : LA RANGÉE PLATEFORMES · COMPTES (5 déc.)
//  Julien : « On ne peut sélectionner par plate-forme nulle part » ; « je veux que ça soit en haut de la page à chaque fois,
//  vu qu'on voit bien le logo de chaque plate-forme » — la MÊME rangée que Ventes et Annonces, sur Achats.
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE : achats Vinted sur plusieurs comptes + 3 achats Leboncoin sur DEUX
//  comptes + 2 achats Vestiaire ; garde réseau : rien ne sort), au téléphone (390 tactile) et à l'ordinateur (1512), en sombre :
//    C1 la rangée est là, TOUT EN HAUT (au-dessus de la recherche et de la grille) : « Toutes », le logo de chaque site
//       (des boutons), « Comptes » ; cibles ≥ 44 au doigt ;
//    C2 choix multiples : Leboncoin + Vestiaire cochés ⇒ la grille ne montre QUE leurs achats (3 + 2), et plus rien de Vinted
//       (ni la ligne du mois, ni les colis à retirer) ;
//    C3 un compte Leboncoin coché ⇒ seulement SES achats (2), par l'identité du compte (« leboncoin:{id} »), jamais le nom ;
//    C4 un compte Vinted coché ⇒ seulement les achats de CE compte (« vinted:{uid} ») ;
//    C5 le choix (sites et comptes) est retenu après rechargement ; « Toutes » + « Tous les comptes » rend tout ;
//    C6 rien ne déborde, aucune erreur de page.
//  Captures : SORTIE (défaut /tmp/banc-achats-filtres) `<fen>-<étape>.png`. `FENETRES=390,1512` ; `BANC_DIST=…` juge un autre
//  build. Preuve « rouge avant » : sur un build d'origin/main, C1 rougit (pas de rangée `data-fsc="achats"`), C2-C5 aussi.
//  Mutation : `voitCompte` rendue toujours vraie (src/achats/FiltreAchats.jsx) ⇒ C3 et C4 rougissent.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');
const FSC = require('./_fsc.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-achats-filtres');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
const ATTENTE = Number(process.env.ATTENTE || 2200);

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// Les achats inventés : Leboncoin (la forme de `lbc_ventes`, `isSeller: false`) sur DEUX comptes (A0, A1 : compte 1 ; A2 : compte 2),
// Vestiaire (`vc_achats`). Les noms des deux comptes Leboncoin sont différents de leur identité (le filtre juge l'identité).
function base() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());
  const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
  const lbc = b.rows.find((r) => r.id === 'lbc_ventes');
  for (let i = 0; i < 3; i++) lbc.data.ventes['A' + i] = { txId: 'A' + i, itemId: String(3300000000 + i), isSeller: false, price: (40 + i) * 100, stepStatus: i ? 'done' : 'shipped', dateVente: iso(i + 2), title: 'Achat Leboncoin banc ' + i,
    account: i < 2 ? 'lbc-account:7100000001' : '7100000002', accountName: i < 2 ? 'Julie Banc' : 'Marc Banc' };
  const achats = {}; for (let i = 0; i < 2; i++) achats['VA' + i] = { nom: 'Achat Vestiaire banc ' + i, montant: { valeur: 60 + i }, etat: i ? 'Livré' : 'En cours', date: iso(i + 3), compte: 'vcA' };
  b.rows = b.rows.filter((r) => r.id !== 'vc_achats'); b.rows.push({ id: 'vc_achats', data: { achats, lecture: { at: iso(0.02) } } });
  return b;
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); return ok; };
const capture = (o, fen, quoi) => o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${quoi}.png`) }).catch(() => {});

// L'état de l'écran : la rangée, la grille (chaque tuile : son site et son compte), la ligne du mois et les colis Vinted.
const etat = (o) => o.pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const barre = [...document.querySelectorAll('[data-fsc="achats"]')].find(v);
  const bs = barre ? [...barre.querySelectorAll('[data-fsc-ouvrir], [data-fsc-choix="toutes"], button[data-fsc-site]')].map((b) => ({ q: b.getAttribute('data-fsc-ouvrir') || b.getAttribute('data-fsc-site') || 'toutes',
    tag: b.tagName, h: Math.round(b.getBoundingClientRect().height), logo: !!b.querySelector('.n-logo-site') || b.hasAttribute('data-fsc-ouvrir') || !b.hasAttribute('data-fsc-site') })) : [];
  const rech = [...document.querySelectorAll('[data-av-cherche], .achv input[type="search"]')].find(v);
  const grille = [...document.querySelectorAll('[data-av-grille]')].find(v);
  const tuiles = [...document.querySelectorAll('[data-av-grille] > li')].filter(v).map((li) => ({ site: li.getAttribute('data-av-tuile-site'), compte: li.getAttribute('data-av-tuile-compte') || '', cle: li.getAttribute('data-av-tuile') }));
  const bb = barre && barre.getBoundingClientRect();
  return {
    barre: barre ? { sites: barre.getAttribute('data-fsc-sites') || '', comptes: barre.getAttribute('data-fsc-comptes') || '', boutons: bs,
      enHaut: (!rech || bb.bottom <= rech.getBoundingClientRect().top + 1) && (!grille || bb.bottom <= grille.getBoundingClientRect().top + 1) } : null,
    tuiles, plus: !!([...document.querySelectorAll('[data-av-plus]')].find(v)),
    mois: !!([...document.querySelectorAll('[data-av-mois]')].find(v)), retirerVinted: [...document.querySelectorAll('[data-av-rangee]')].filter(v).length,   // un colis Vinted à retirer = une rangée
    debord: document.documentElement.scrollWidth > innerWidth + 1,
  };
});
// Tout afficher : toutes les tuiles (« Voir plus » jusqu'au bout).
async function toutesTuiles(o, tel) {
  for (let i = 0; i < 30; i++) {
    const l = o.pg.locator('[data-av-plus]').filter({ visible: true }).first();
    if (!(await l.count())) break;
    await (tel ? l.tap() : l.click()).catch(() => {}); await o.pg.waitForTimeout(250);
  }
}
async function comptesFeuille(o, tel) {
  if (!(await o.pg.locator('[data-fsc="achats"] [data-fsc-ouvrir="comptes"]').filter({ visible: true }).count())) return null;
  const l = o.pg.locator('[data-fsc="achats"] [data-fsc-ouvrir="comptes"]').filter({ visible: true }).first();
  await (tel ? l.tap() : l.click()).catch(() => {}); await o.pg.waitForTimeout(700);
  const r = await o.pg.evaluate(() => { const f = [...document.querySelectorAll('[data-fsc-feuille="comptes"]')].find((e) => e.getClientRects().length);
    return f ? [...f.querySelectorAll('[data-fsc-compte]')].map((e) => ({ cle: e.getAttribute('data-fsc-compte'), n: Number(e.getAttribute('data-fsc-n')), libelle: (e.textContent || '').trim().slice(0, 60) })) : null; });
  await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(600);
  return r;
}
async function aller(o) {
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await o.pg.waitForSelector('[data-av-grille]', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(ATTENTE);
}

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) {
      const tel = Number(fen) < 600;
      const ou = String(fen);
      const o = await P.ouvrir(nav, { W: Number(fen), sombre: true, b: base(), url: '/?tab=journee', api: B.apiVolume });
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_filtre_plateformes'); localStorage.removeItem('vrm_achats_vue'); localStorage.removeItem('vrm_achats_vue_tel'); } catch (_) {} });
      try {
        await aller(o);
        // ── C1 ──
        let e = await etat(o);
        await capture(o, fen, '0-toutes');
        const sitesB = e.barre ? e.barre.boutons.filter((x) => x.q !== 'toutes' && x.q !== 'comptes') : [];
        dit(!!e.barre && e.barre.boutons.some((x) => x.q === 'toutes') && sitesB.length >= 2 && sitesB.every((x) => x.logo && x.tag === 'BUTTON') && e.barre.boutons.some((x) => x.q === 'comptes'),
          `C1 ${ou} : la rangée Toutes · logos des sites · Comptes est là`, e.barre);
        dit(!!e.barre && e.barre.enHaut, `C1 ${ou} : la rangée est en haut (au-dessus de la recherche et de la grille)`, e.barre);
        if (tel) dit(!!e.barre && e.barre.boutons.every((x) => x.h >= 44), `C1 ${ou} : cibles ≥ 44 au doigt`, e.barre && e.barre.boutons);
        dit(e.mois, `C1 ${ou} : sous « Toutes », la ligne du mois (Vinted) est là — C2 la juge ensuite cachée`, { mois: e.mois, retirer: e.retirerVinted });
        await toutesTuiles(o, tel); e = await etat(o);
        const sites0 = [...new Set(e.tuiles.map((t) => t.site))].sort();
        dit(sites0.includes('vinted') && sites0.includes('leboncoin') && sites0.includes('vestiaire'), `C1 ${ou} : « Toutes » mêle Vinted, Leboncoin et Vestiaire (${e.tuiles.length} tuiles)`, sites0);
        dit(e.tuiles.filter((t) => t.site !== 'vinted').every((t) => t.site === 'vestiaire' || /^leboncoin:7100000001$|^leboncoin:7100000002$/.test(t.compte)),
          `C1 ${ou} : chaque achat Leboncoin porte l'identité de SON compte`, e.tuiles.filter((t) => t.site === 'leboncoin'));
        // ── C2 : Leboncoin + Vestiaire ──
        await FSC.choisirSite(o.pg, tel, 'achats', 'leboncoin');
        await FSC.cocherSite(o.pg, tel, 'achats', 'vestiaire'); await o.pg.waitForTimeout(800);
        await toutesTuiles(o, tel); e = await etat(o);
        await capture(o, fen, '1-deux-plateformes');
        const parS = (l) => l.reduce((m, t) => { m[t.site] = (m[t.site] || 0) + 1; return m; }, {});
        dit(e.barre && e.barre.sites === 'leboncoin,vestiaire', `C2 ${ou} : deux plateformes cochées`, e.barre && e.barre.sites);
        dit(e.tuiles.length === 5 && parS(e.tuiles).leboncoin === 3 && parS(e.tuiles).vestiaire === 2, `C2 ${ou} : la grille ne montre que Leboncoin (3) et Vestiaire (2)`, parS(e.tuiles));
        dit(!e.mois && e.retirerVinted === 0, `C2 ${ou} : rien de Vinted (ni la ligne du mois, ni les colis à retirer)`, { mois: e.mois, retirer: e.retirerVinted });
        // ── C3 : un compte Leboncoin ──
        await FSC.choisirSite(o.pg, tel, 'achats', 'toutes');
        const opts = await comptesFeuille(o, tel);
        const c1 = (opts || []).find((x) => x.cle === 'leboncoin:7100000001'), c2 = (opts || []).find((x) => x.cle === 'leboncoin:7100000002');
        dit(!!c1 && c1.n === 2 && !!c2 && c2.n === 1, `C3 ${ou} : la feuille Comptes a les deux comptes Leboncoin, chacun son nombre (2 et 1)`, opts);
        dit((opts || []).some((x) => /^vinted:\d+$/.test(x.cle)), `C3 ${ou} : la feuille Comptes a les comptes Vinted (« vinted:{uid} »)`, opts);
        await FSC.choisirCompte(o.pg, tel, 'achats', 'leboncoin:7100000001');
        await toutesTuiles(o, tel); e = await etat(o);
        await capture(o, fen, '2-compte-leboncoin');
        dit(e.barre && e.barre.comptes === 'leboncoin:7100000001', `C3 ${ou} : le compte Leboncoin 1 est coché`, e.barre && e.barre.comptes);
        dit(e.tuiles.length === 2 && e.tuiles.every((t) => t.site === 'leboncoin' && t.compte === 'leboncoin:7100000001'), `C3 ${ou} : seulement SES 2 achats`, e.tuiles);
        // ── C4 : un compte Vinted ──
        const cv = (opts || []).filter((x) => /^vinted:\d+$/.test(x.cle)).sort((a, b) => b.n - a.n)[0];
        if (cv) {
          await FSC.choisirCompte(o.pg, tel, 'achats', cv.cle);
          await toutesTuiles(o, tel); e = await etat(o);
          await capture(o, fen, '3-compte-vinted');
          dit(e.tuiles.length > 0 && e.tuiles.every((t) => t.site === 'vinted' && t.compte === cv.cle), `C4 ${ou} : un compte Vinted coché ⇒ seulement ses achats (${e.tuiles.length})`, e.tuiles.slice(0, 6));
        } else dit(false, `C4 ${ou} : un compte Vinted à cocher`, opts);
        // ── C5 : retenu, puis tout rendu ──
        await FSC.choisirCompte(o.pg, tel, 'achats', 'leboncoin:7100000001');
        await FSC.cocherSite(o.pg, tel, 'achats', 'leboncoin'); await o.pg.waitForTimeout(600);
        await aller(o); e = await etat(o);
        dit(e.barre && e.barre.sites === 'leboncoin' && e.barre.comptes === 'leboncoin:7100000001', `C5 ${ou} : sites et comptes retenus après rechargement`, e.barre && { s: e.barre.sites, c: e.barre.comptes });
        await FSC.choisirSite(o.pg, tel, 'achats', 'toutes'); await FSC.choisirCompte(o.pg, tel, 'achats', '');
        await toutesTuiles(o, tel); e = await etat(o);
        dit(e.barre && !e.barre.sites && !e.barre.comptes && e.tuiles.length > 5, `C5 ${ou} : « Toutes » + « Tous les comptes » rend tout (${e.tuiles.length} tuiles)`, e.barre);
        // ── C6 ──
        dit(!e.debord, `C6 ${ou} : rien ne déborde`);
      } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
      dit(!o.erreurs.length, `C6 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} achats-filtres : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
}
principal().catch((e) => { console.error(e); process.exit(1); });
