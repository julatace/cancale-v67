// ════════════════════════════════════════════════════════════════════════════
//  BANC — ANNONCES : LA RANGÉE PLATEFORMES · COMPTES EN HAUT (5 déc.)
//  Julien : « On ne peut sélectionner par plate-forme nulle part » ; « je veux que ça soit en haut de la page à chaque fois,
//  vu qu'on voit bien le logo de chaque plate-forme ».
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE : Vinted sur plusieurs comptes + Leboncoin + eBay + Vestiaire ; garde
//  réseau : rien ne sort), au téléphone (390 tactile) et à l'ordinateur (1512), en sombre :
//    N1 la rangée est là, juste sous le titre (au téléphone AVANT la recherche ; à l'ordinateur au-dessus du tableau) :
//       « Toutes », le LOGO et le nom de chaque site (boutons, ≥ 44 au doigt), « Comptes » visible sans défiler ;
//    N2 deux sites cochés ⇒ chaque article montré a une annonce sur l'un d'eux, et rien d'autre ;
//    N3 un compte coché ⇒ chaque article montré a une annonce de CE compte ;
//    N4 un seul contrôle des comptes : ni « Tous les comptes » au tableau, ni puces de comptes dans la liste, ni « Site » au menu ;
//    N5 rien ne déborde, aucune erreur de page.
//  Captures : SORTIE (défaut /tmp/banc-annonces-filtres). `BANC_DIST=…` juge un autre build. Preuve « rouge avant » : sur un
//  build d'origin/main, N1 rougit (aucune rangée `[data-fsc]`). Mutation : `filtrerSites`… sans effet n'agit pas ici (Annonces
//  restreint les annonces lui-même) : la mutation est la garde de `modeleF` rendue vide (src/ecrans/AnnoncesEgalite.jsx) ⇒ N2 rougit.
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
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-annonces-filtres');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
const ATTENTE = Number(process.env.ATTENTE || 2200);

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
const base = () => ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); return ok; };
const capture = (o, fen, quoi) => o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${quoi}.png`) }).catch(() => {});

// L'état : la rangée (sa place, ses puces), la liste (les sites et comptes de chaque article montré).
const etat = (o) => o.pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const r = [...document.querySelectorAll('[data-fsc="annonces"]')].find(v);
  const rech = [...document.querySelectorAll('.n-page-recherche, .n-eg-recherche, [data-tt-outils]')].find(v);
  const titre = [...document.querySelectorAll('.n-grand-titre, h1')].find(v);
  const c = r && r.querySelector('[data-fsc-ouvrir="comptes"]'); const cr = c && c.getBoundingClientRect();
  const puces = r ? [...r.querySelectorAll('button[data-fsc-site], [data-fsc-choix="toutes"]')].map((b) => ({ cle: b.getAttribute('data-fsc-site') || 'toutes', h: Math.round(b.getBoundingClientRect().height),
    logo: !!b.querySelector('.n-logo-site'), nom: (b.textContent || '').replace(/\d+/g, '').trim() })) : [];
  // Les articles montrés : au tableau, les logos de chaque rangée ; au téléphone, les cases de la grille.
  const lignes = [...document.querySelectorAll('[data-tt-ligne], [data-eg-article], [data-ad-carte]')].filter(v).filter((e, i, a) => !a.some((x) => x !== e && x.contains(e)));
  // Les sites d'un article : ceux que SA carte porte (`data-ad-sites`, `data-eg-sites`), sinon les logos de sa rangée.
  const sitesDe = (e) => { const d = e.getAttribute('data-ad-sites') || e.getAttribute('data-eg-sites'); return d != null ? d.split(',').filter(Boolean) : [...new Set([...e.querySelectorAll('.n-logo-site[data-site]')].map((x) => x.getAttribute('data-site')))]; };
  return {
    rangee: r ? { haut: Math.round(r.getBoundingClientRect().top), sousTitre: !titre || r.getBoundingClientRect().top >= titre.getBoundingClientRect().bottom - 1,
      avantRecherche: !rech || r.getBoundingClientRect().bottom <= rech.getBoundingClientRect().top + 1, comptesVu: !!cr && cr.left >= 0 && cr.right <= innerWidth + 1,
      sites: r.getAttribute('data-fsc-sites'), comptes: r.getAttribute('data-fsc-comptes'), puces } : null,
    n: lignes.length, sites: lignes.map(sitesDe),
    etiquetteComptes: [...document.querySelectorAll('[data-tt-compte]')].filter(v).length,
    pucesComptesListe: [...document.querySelectorAll('[data-ad-puce^="compte:"]')].filter(v).length,
    menuSite: !!document.querySelector('[data-tt-ouvre="filtre:site"]'),
    nTableau: (() => { const t = [...document.querySelectorAll('[data-tt-nombre]')].find(v); return t ? Number(t.getAttribute('data-tt-nombre')) : null; })(),
    debord: document.documentElement.scrollWidth > innerWidth + 1,
  };
});

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) {
      const tel = Number(fen) < 600;
      const ou = String(fen);
      const o = await P.ouvrir(nav, { W: Number(fen), sombre: true, b: base(), url: '/?tab=journee', api: B.apiVolume });
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
      try {
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE * 2);
        await o.pg.waitForSelector('[data-fsc="annonces"]', { timeout: 20000 }).catch(() => {});
        let e = await etat(o);
        await capture(o, fen, '1-toutes');
        // ── N1 ──
        const R = e.rangee;
        dit(!!R, `N1 ${ou} : la rangée Plateformes · Comptes est là`, e);
        if (R) {
          dit(R.sousTitre && R.avantRecherche, `N1 ${ou} : sous le titre, avant la recherche / le tableau`, R);
          const s = R.puces.filter((p) => p.cle !== 'toutes');
          dit(R.puces[0] && R.puces[0].cle === 'toutes' && s.length >= 3 && s.every((p) => p.logo && p.nom.length > 1), `N1 ${ou} : « Toutes », puis le logo ET le nom de chaque site (${s.map((p) => p.cle).join(', ')})`, R.puces);
          if (tel) dit(R.puces.every((p) => p.h >= 44), `N1 ${ou} : cibles ≥ 44 au doigt`, R.puces.map((p) => p.h));
          dit(R.comptesVu, `N1 ${ou} : « Comptes » visible sans faire défiler la rangée`, R);
        }
        // ── N4 ──
        dit(e.etiquetteComptes === 0 && e.pucesComptesListe === 0 && !e.menuSite, `N4 ${ou} : un seul contrôle des comptes et du site (la rangée)`, { etiquette: e.etiquetteComptes, puces: e.pucesComptesListe, menuSite: e.menuSite });
        const n0 = tel ? e.n : e.nTableau;
        // ── N2 : Leboncoin + eBay ──
        await FSC.choisirSite(o.pg, tel, 'annonces', 'leboncoin'); await FSC.cocherSite(o.pg, tel, 'annonces', 'ebay'); await o.pg.waitForTimeout(900);
        e = await etat(o);
        await capture(o, fen, '2-deux-sites');
        dit(e.rangee && e.rangee.sites === 'leboncoin,ebay', `N2 ${ou} : Leboncoin ET eBay cochés`, e.rangee && e.rangee.sites);
        // Une puce cochée est à l'encre, jamais verte (le vert est pour l'argent — src/CLAUDE.md).
        const fond = await o.pg.evaluate(() => { const b = [...document.querySelectorAll('[data-fsc="annonces"] button[data-fsc-site][aria-pressed="true"] .n-ad-puce-pilule')].find((x) => x.getClientRects().length); return b ? getComputedStyle(b).backgroundColor : ''; });
        const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(fond); const [r, g, bl] = m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
        dit(!!m && !(g > r + 25 && g > bl + 25), `N2 ${ou} : une puce cochée n'est pas verte (${fond})`, fond);
        dit(e.n > 0 && e.sites.every((s) => s.includes('leboncoin') || s.includes('ebay')), `N2 ${ou} : chaque article montré est sur Leboncoin ou eBay (${e.n})`, e.sites.slice(0, 8));
        dit(e.sites.every((s) => s.every((x) => x === 'leboncoin' || x === 'ebay')), `N2 ${ou} : aucune annonce d'un autre site sur ces articles`, e.sites.filter((s) => s.some((x) => x !== 'leboncoin' && x !== 'ebay')).slice(0, 5));
        // ── N3 : un compte Vinted ──
        await FSC.choisirSite(o.pg, tel, 'annonces', 'toutes');
        let choisi = null;
        if (await (async () => { const b = o.pg.locator('[data-fsc="annonces"] [data-fsc-ouvrir="comptes"]').filter({ visible: true }).first(); if (!(await b.count())) return false; await (tel ? b.tap() : b.click()); await o.pg.waitForTimeout(600); return true; })()) {
          choisi = await o.pg.evaluate(() => { const f = [...document.querySelectorAll('[data-fsc-feuille="comptes"]')].find((x) => x.getClientRects().length); const c = f && [...f.querySelectorAll('[data-fsc-compte]')].find((x) => /^vinted:/.test(x.getAttribute('data-fsc-compte')));
            return c ? { cle: c.getAttribute('data-fsc-compte'), n: Number(c.getAttribute('data-fsc-n')) } : null; });
          await capture(o, fen, '3-feuille-comptes');
          if (choisi) { const l = o.pg.locator(`[data-fsc-feuille="comptes"] [data-fsc-compte="${choisi.cle}"]`).filter({ visible: true }).first(); await (tel ? l.tap() : l.click()).catch(() => {}); }
          await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(900);
        }
        e = await etat(o);
        await capture(o, fen, '4-un-compte');
        dit(!!choisi && e.rangee && e.rangee.comptes === choisi.cle, `N3 ${ou} : un compte coché par SON identité (${choisi && choisi.cle})`, { choisi, rangee: e.rangee && e.rangee.comptes });
        dit(e.n > 0 && e.sites.every((s) => s.length === 1 && s[0] === 'vinted') && (tel ? e.n <= n0 : e.nTableau < n0), `N3 ${ou} : la liste ne garde que ses annonces Vinted (${tel ? e.n : e.nTableau} sur ${n0})`, { n: e.n, nTableau: e.nTableau, n0, sites: e.sites.slice(0, 5) });
        await FSC.choisirCompte(o.pg, tel, 'annonces', '');
        e = await etat(o);
        dit(e.rangee && !e.rangee.comptes && (tel ? true : e.nTableau === n0), `N3 ${ou} : « Tous les comptes » rend tout`, { comptes: e.rangee && e.rangee.comptes, nTableau: e.nTableau, n0 });
        dit(!e.debord, `N5 ${ou} : rien ne déborde`);
      } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
      dit(!o.erreurs.length, `N5 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} annonces-filtres : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  if (rouges) process.exitCode = 1;
}
if (require.main === module) principal();
