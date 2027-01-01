// ════════════════════════════════════════════════════════════════════════════
//  BANC — ANNONCES AU TÉLÉPHONE : FILTRES CARRÉS, VUE D'ENSEMBLE, REGROUPER, COMPTES, BROUILLONS, GRILLE (31 déc. 2026)
//  Julien, 31 déc. : « une vision plus globale de mes annonces ; trier par marque, par taille ; ces filtres ne sont vraiment pas
//  beaux du tout ; on ne voit pas le nom du compte ; deux brouillons ne sont pas du tout sur mon Vinted ».
//  L'app RENDUE (`BANC_DIST`), base INVENTÉE (_base-neuf-comptes.cjs : un gros compte, trois à 1, cinq à 0), 390 tactile sombre :
//    F1 la feuille Filtres : marges de 16, dans CHAQUE grille des cases de même largeur, alignées, 44 au doigt, aucun nombre coupé ;
//    F2 les comptes : le plus fourni d'abord, ceux à 0 repliés sous une ligne qui dit combien ;
//    F3 « Voir N annonces » suit chaque toucher (le nombre de la case) — délai mesuré ;  F4 ce qui est posé est rappelé en haut, sa croix le retire ;
//    F5 dans l'espace d'un site, aucun filtre compté tant que rien n'est posé ;
//    E1 la bande : chaque chiffre = la base, calculé ici à part ; E2 chacun ouvre SA liste, du même nombre ; E3 le premier article reste sur le premier écran ;
//    C1 plusieurs comptes ⇒ chaque rangée et chaque case dit le sien ; C2 un seul ⇒ dit une fois, jamais par rangée ;
//    B1 un brouillon dit son compte et son origine ; B2 pas revu ⇒ combien de jours et le geste ; B3 « Retirer d'ici » le sort de la liste et du nombre ;
//    R1 regrouper par marque : nombre et valeur de chaque groupe = la base ; R2 il s'ouvre sur ses articles ; R3 la répartition : toucher = filtrer ;
//    S1 des annonces de plusieurs sites mêlées ⇒ chaque rangée et chaque case montre le logo du site sur l'avatar du compte, rien ne sort de la carte ;
//    G1 la grille à trois colonnes, gardée après un rechargement ; G2 à 1 000 annonces : peu de cases montées, défilement sans trou.
//  Preuve « rouge avant » : sur le build de claude/v19-pub, F1, F2, F5, E1, C1, B1, R1, G1 rougissent. `PARTIES=filtres,bande,…` · `SORTIE=` captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), N = require('./_base-neuf-comptes.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-annonces-ensemble'); fs.mkdirSync(SORTIE, { recursive: true });
const PARTIES = String(process.env.PARTIES || 'filtres,bande,comptes,brouillons,groupes,grille,sites,volume').split(',');
const O = process.env.BANC_URL || `http://localhost:${P.PORT}`;
// Combien de fois la machine est plus lente qu'au repos : une boucle connue (≈ 100 ms sur une machine libre), jamais moins de 1.
const MACHINE = (() => { let m = Infinity; for (let k = 0; k < 3; k++) { const t = process.hrtime.bigint(); let x = 0; for (let i = 0; i < 2e7; i++) x = (x + i * 7) % 1000003; m = Math.min(m, Number(process.hrtime.bigint() - t) / 1e6 + (x < 0 ? 1 : 0)); } return Math.max(1, Math.round((m / 100) * 10) / 10); })();
let verts = 0, rouges = 0;
const dit = (ok, q, d) => { ok ? verts++ : rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + q + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500))); return ok; };
const nettoie = (t) => Number(String(t || '').replace(/[^\d]/g, ''));

async function ouvrir(nav, b, ls = {}) {
  const o = await J.ouvrir(P, nav, { W: 390, b, ls });
  await o.pg.goto(O + '/?tab=annonces', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(o.pg);
  await o.pg.locator('[data-ad-v4] [data-eg-article]').filter({ visible: true }).first().waitFor({ timeout: 90000 }).catch(() => {}); await o.pg.waitForTimeout(2500);
  return o;
}
const toucher = async (pg, sel, ms = 450) => { const l = pg.locator(sel).filter({ visible: true }).first(); if (!(await l.count())) return false; await l.tap({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(ms); return true; };
// (machine chargée) le nombre ATTENDU a jusqu'à 10 s pour venir : jamais un délai fixe ; au-delà, on rend ce qui est vraiment là.
const nListe = async (pg, voulu) => { let n = -1; for (let t = Date.now(); Date.now() - t < 10000;) { n = await nLu(pg); if (voulu == null || n === voulu) break; await pg.waitForTimeout(150); } return n; };
const triLu = async (pg, voulu) => { let t = ''; for (let t0 = Date.now(); Date.now() - t0 < 10000;) { t = await pg.evaluate(() => (document.querySelector('[data-ad-v4-tri]') || { getAttribute: () => '' }).getAttribute('data-ad-v4-tri')); if (t === voulu) break; await pg.waitForTimeout(150); } return t; };
const nLu = (pg) => pg.evaluate(() => { const g = [...document.querySelectorAll('[data-ad-v4] [data-inv-grille]')].find((e) => e.getClientRects().length); return g ? Number(g.getAttribute('data-inv-n')) : 0; });
// la base, comptée ICI (sans les règles de l'app)
function attendu(b) {
  const T = []; for (const r of b.rows) { const m = /^harvest_(\d+)_listings$/.exec(r.id); if (!m) continue; const age = Date.now() - Date.parse(r.data.capturedAt); for (const x of r.data.payload.items) T.push({ ...x, uid: m[1], age }); }
  const enl = T.filter((x) => !x.is_draft && !x.is_hidden && x.age < 864e5), som = (l, f) => l.reduce((s, x) => s + f(x), 0), prix = (x) => Number(x.price.amount);
  return { T, enl, n: enl.length, vues: som(enl, (x) => x.view_count), favoris: som(enl, (x) => x.favourite_count), valeur: som(enl, prix), dorment: enl.filter((x) => Date.now() - Date.parse(x.created_at_ts) >= 30 * 864e5).length,
    masquees: T.filter((x) => x.is_hidden).length, br: T.filter((x) => x.is_draft), prix };
}

(async () => {
  if (!process.env.BANC_URL) await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const cap = (pg, n) => pg.screenshot({ path: path.join(SORTIE, n + '.png') }).catch(() => {});
  try {
    if (PARTIES.some((x) => !['volume', 'sites'].includes(x))) {
    const b = N.base(), A = attendu(b), o = await ouvrir(nav, b), pg = o.pg;
    await cap(pg, '1-liste');
    if (PARTIES.includes('bande')) {
      const e = await pg.evaluate(() => ({ v: Object.fromEntries([...document.querySelectorAll('[data-ens]')].map((x) => [x.getAttribute('data-ens'), x.querySelector('.ens-v').textContent])), y: (() => { const l = [...document.querySelectorAll('[data-ad-v4] [data-eg-article]')].find((x) => x.getClientRects().length); return l ? l.getBoundingClientRect().bottom : 9999; })(),
        nav: (() => { const n = document.querySelector('.n-onglets'); return n ? n.getBoundingClientRect().top : 844; })(), pil: [...document.querySelectorAll('[data-ad-v4-pilules] [data-eg-segment="enligne"]')].map((x) => x.getAttribute('data-eg-segment-n'))[0] }));
      for (const k of ['valeur', 'vues', 'favoris', 'dorment', 'masquees']) dit(nettoie(e.v[k]) === Math.round(A[k]) && !!e.v[k], `E1 ${k} : ${e.v[k]} = la base (${Math.round(A[k])})`, e.v);
      dit(Number(e.pil) === A.n, `E1 « En ligne ${e.pil} » = la base (${A.n})`);
      dit(e.y < e.nav, `E3 le premier article est entier sur le premier écran (bas ${Math.round(e.y)}, barre ${Math.round(e.nav)})`, e);
      for (const k of ['dorment', 'masquees']) { await toucher(pg, `[data-ens="${k}"]`, 900); const n = await nListe(pg, A[k]); dit(n === A[k], `E2 toucher « ${k} » ouvre sa liste : ${n} = ${A[k]}`); if (k === 'dorment') await cap(pg, '1b-dorment'); await toucher(pg, `[data-ens="${k}"]`, 300); await nListe(pg, A.n); }
      for (const k of ['valeur', 'vues', 'favoris']) { await toucher(pg, `[data-ens="${k}"]`, 700); const t = await triLu(pg, { valeur: 'prixHaut', vues: 'vues', favoris: 'favoris' }[k]), n = await nListe(pg, A.n); dit(n === A.n && t === { valeur: 'prixHaut', vues: 'vues', favoris: 'favoris' }[k], `E2 toucher « ${k} » : les ${n} en ligne, triées (${t})`); await toucher(pg, `[data-ens="${k}"]`, 300); await triLu(pg, 'recent'); }
    }
    if (PARTIES.includes('filtres')) {
      const badge = await pg.evaluate(() => (document.querySelector('[data-af-filtrer]') || { getAttribute: () => null }).getAttribute('data-af-filtrer'));
      dit(badge === '0', 'F5 rien de posé ⇒ aucun filtre compté', badge);
      await toucher(pg, '[data-af-filtrer]', 1500); await pg.locator('[data-af-feuille]').first().waitFor({ timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600); await cap(pg, '2-filtres');
      const m = await pg.evaluate(() => { const c = document.querySelector('[data-ad-v4-filtres] .n-feuille-corps'); const r = (e) => { const q = e.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), w: Math.round(q.width * 10) / 10, h: Math.round(q.height) }; };
        return { h: c ? c.scrollHeight : 0, grilles: [...document.querySelectorAll('[data-ad-v4-filtres] .flt-grille')].map((g) => ({ g: r(g), c: [...g.children].map(r) })), blocs: [...document.querySelectorAll('[data-ad-v4-filtres] .flt-comptes')].map(r),
          coupes: [...document.querySelectorAll('[data-ad-v4-filtres] :is(.flt-case-n, .flt-compte-n)')].filter((e) => e.scrollWidth > e.clientWidth + 1).length, puces: [...document.querySelectorAll('[data-ad-v4-filtres] [data-af-valeur], [data-ad-v4-filtres] [data-af-compte]')].map(r), coupesT: [...document.querySelectorAll('[data-ad-v4-filtres] .flt-case-t')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
          deborde: c ? c.scrollWidth > c.clientWidth + 1 : null }; });
      dit(m.grilles.length >= 4 && m.grilles.every((x) => x.g.l === 16 && x.g.r === 374), 'F1 chaque grille va de 16 à 374 (marges de 16)', m.grilles.map((x) => x.g));
      dit(m.grilles.length >= 4 && m.grilles.every((x) => Math.max(...x.c.map((y) => y.w)) - Math.min(...x.c.map((y) => y.w)) <= 1), 'F1 dans chaque grille, des cases de même largeur');
      dit(m.puces.length && m.puces.every((x) => x.h >= 44), 'F1 44 px au doigt', m.puces.filter((x) => x.h < 44).slice(0, 3)); dit(!m.coupes && !m.deborde, 'F1 aucun nombre coupé, rien ne déborde', m.coupes); dit(m.grilles.length && !m.coupesT.length, 'F1 aucun nom coupé dans cette base', m.coupesT);
      console.log(`     hauteur de la feuille : ${m.h} px`);
      const c = await pg.evaluate(() => ({ l: [...document.querySelectorAll('[data-af-compte]')].map((e) => Number((e.querySelector('.n-af-puce-n') || {}).textContent)), z: (document.querySelector('[data-flt-vides]') || { getAttribute: () => null }).getAttribute('data-flt-vides') }));
      dit(c.l.length && c.l.every((x, i) => !i || c.l[i - 1] >= x) && c.l[0] === 85, 'F2 comptes du plus au moins fourni', c.l); dit(Number(c.z) >= 2 && !c.l.includes(0), `F2 les comptes à 0 repliés (${c.z})`, c);
      for (const sel of ['[data-af-section="marque"] [data-af-valeur]', '[data-af-section="taille"] [data-af-valeur]']) {
        const r = await pg.evaluate((s) => new Promise((ok) => { const e = [...document.querySelectorAll(s)].find((x) => Number(x.getAttribute('data-af-n')) > 1); const n = e.getAttribute('data-af-n'), v = document.querySelector('[data-ad-v4-voir]'), t = performance.now(); e.click(); const f = () => { if (v.getAttribute('data-ad-v4-voir') === n || performance.now() - t > 3000) ok({ n, vu: v.getAttribute('data-ad-v4-voir'), ms: Math.round(performance.now() - t) }); else requestAnimationFrame(f); }; f(); }), sel);
        dit(r.vu === r.n && r.ms < 400 * MACHINE, `F3 « Voir ${r.vu} » suit le toucher (${r.ms} ms, machine ×${MACHINE})`, r);
      }
      await pg.waitForTimeout(300); await pg.evaluate(() => { const k = document.querySelector('[data-ad-v4-filtres] .n-feuille-corps'); if (k) k.scrollTop = 0; }); await pg.waitForTimeout(200); await cap(pg, '3-filtres-poses');
      const na = await pg.evaluate(() => document.querySelectorAll('[data-flt-actif]').length); dit(na === 2, 'F4 les deux choix sont rappelés en haut', na);
      await toucher(pg, '[data-flt-actif]'); dit((await pg.evaluate(() => document.querySelectorAll('[data-flt-actif]').length)) === 1, 'F4 sa croix en retire un');
      await toucher(pg, '[data-ad-v4-effacer]'); dit(Number(await pg.evaluate(() => (document.querySelector('[data-ad-v4-voir]') || { getAttribute: () => '' }).getAttribute('data-ad-v4-voir'))) === A.n, 'F4 « Effacer » rend tout');
      await pg.evaluate(() => { const k = document.querySelector('[data-ad-v4-filtres] .n-feuille-corps'); if (k) k.scrollTop = 520; }); await pg.waitForTimeout(250); await cap(pg, '3b-filtres-suite'); await pg.evaluate(() => { const k = document.querySelector('[data-ad-v4-filtres] .n-feuille-corps'); if (k) k.scrollTop = 9999; }); await pg.waitForTimeout(250); await cap(pg, '3c-filtres-bas');
      await toucher(pg, '[data-ad-v4-voir]', 700);
    }
    if (PARTIES.includes('comptes')) {
      const lu = () => pg.evaluate(() => { const l = [...document.querySelectorAll('[data-ad-v4] [data-eg-article]')].filter((x) => x.getClientRects().length); return { n: l.length, avec: l.filter((x) => x.querySelector('[data-ens-compte]')).length, seul: !!document.querySelector('[data-ens-seul]'), puce: !!document.querySelector('[data-af-actif^="compte:"]') }; });
      const e = await lu(); dit(e.n > 0 && e.avec === e.n, `C1 chaque rangée dit son compte (${e.avec}/${e.n})`, e);
      await toucher(pg, '[data-af-filtrer]', 1200); await toucher(pg, '[data-af-compte]'); await toucher(pg, '[data-ad-v4-voir]', 700); const e2 = await lu(); await cap(pg, '4-un-compte');
      dit(e2.n > 0 && e2.avec === 0 && (e2.puce || e2.seul), 'C2 un seul compte : dit une fois en tête, jamais par rangée', e2); await toucher(pg, '[data-af-effacer]', 600);
    }
    if (PARTIES.includes('brouillons')) {
      await toucher(pg, '[data-ad-v4-pilules] [data-eg-segment="apublier"]', 1400); await cap(pg, '5-brouillons');
      const lu = () => pg.evaluate(() => ({ l: [...document.querySelectorAll('[data-ad-v4] [data-eg-article]')].filter((x) => x.getClientRects().length).map((x) => ({ c: (x.querySelector('[data-ens-compte]') || {}).textContent || '', o: (x.querySelector('[data-ens-brouillon]') || {}).textContent || '', a: !!x.querySelector('[data-ens-ancien]'), id: x.getAttribute('data-eg-article') })), v: (document.querySelector('[data-ens-vieux]') || {}).textContent || '', g: !!document.querySelector('[data-ens-ouvrir-vinted]'), p: (document.querySelector('[data-ad-v4-pilules] [data-eg-segment="apublier"]') || { getAttribute: () => '' }).getAttribute('data-eg-segment-n') }));
      const e = await lu(); dit(e.l.length === A.br.length && e.l.every((x) => x.c && x.o), 'B1 chaque brouillon dit son compte et son origine', e.l);
      dit(e.l.filter((x) => x.a).length === 2 && e.l.slice(-2).every((x) => x.a) && /12/.test(e.l.map((x) => x.o).join()) && e.g && /nina_b/.test(e.v), 'B2 deux pas revus, en dernier, avec leurs jours, leurs comptes et le geste', e);
      await pg.evaluate((id) => { const x = document.querySelector(`[data-eg-article="${id}"] .n-ar-corps`); if (x) x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }, (e.l[e.l.length - 1] || {}).id); await pg.waitForTimeout(900);
      const g = await toucher(pg, '[data-ad-geste="retirerBrouillon"]', 1200); const e3 = await lu(); dit(g && e3.l.length === A.br.length - 1 && Number(e3.p) === e3.l.length, 'B3 « Retirer d’ici » : hors de la liste et du nombre', e3);
      await toucher(pg, '[data-ad-v4-pilules] [data-eg-segment="enligne"]', 800);
    }
    if (PARTIES.includes('groupes')) {
      await toucher(pg, '[data-ad-v4-tri]', 900); await cap(pg, '6-tri'); await toucher(pg, '[data-ens-regrouper="marque"]', 1000); await cap(pg, '7-par-marque');
      const g = await pg.evaluate(() => [...document.querySelectorAll('[data-ens-groupe]')].map((x) => [x.getAttribute('data-ens-groupe'), Number(x.getAttribute('data-ens-groupe-n')), Number(x.getAttribute('data-ens-groupe-v'))]));
      const at = {}; for (const x of A.enl) { const k = x.brand_title.toLowerCase().replace(/’/g, "'"); at[k] = at[k] || [0, 0]; at[k][0]++; at[k][1] += Math.round(A.prix(x) * 100); }
      dit(g.length === Object.keys(at).length && g.every(([k, n, v]) => at[k] && at[k][0] === n && at[k][1] === v), `R1 ${g.length} marques, nombre et valeur = la base`, g.slice(0, 4));
      await toucher(pg, '[data-ens-groupe] .ens-groupe-t', 700); await cap(pg, '7b-marque-ouverte'); const n1 = await nListe(pg, g[0] && g[0][1]); dit(g[0] && n1 === g[0][1], `R2 la première s'ouvre sur ses ${n1} articles`); await toucher(pg, '[data-af-effacer]', 700);
      await toucher(pg, '[data-ens-detail]', 1000); await cap(pg, '8-detail'); await pg.evaluate(() => { const k = document.querySelector('[data-ens-feuille] .n-feuille-corps'); if (k) k.scrollTop = 560; }); await pg.waitForTimeout(250); await cap(pg, '8b-detail-suite');
      await toucher(pg, '[data-ens-rep="marque"] [data-ens-rep-cle]', 900); const n2 = await nListe(pg, g[0] && g[0][1]); dit(g[0] && n2 === g[0][1], `R3 toucher la marque dans la répartition filtre (${n2})`); await toucher(pg, '[data-af-effacer]', 600);
    }
    if (PARTIES.includes('grille')) {
      await toucher(pg, '[data-ad-vue-bascule]', 900); await cap(pg, '9-grille');
      const lu = () => pg.evaluate(() => { const g = [...document.querySelectorAll('[data-ad-v4] [data-inv-grille]')].find((x) => x.getClientRects().length); const c = [...document.querySelectorAll('[data-ad-v4] [data-ad-carte]')].filter((x) => x.getClientRects().length); return { cols: g ? g.getAttribute('data-inv-cols') : '', n: c.length, cpt: c.filter((x) => x.querySelector('[data-ens-compte]')).length }; });
      const e = await lu(); dit(e.cols === '3' && e.n > 6, 'G1 trois colonnes', e); dit(e.n && e.cpt === e.n, 'C1 chaque case dit son compte', e);
      await pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(pg); await pg.locator('[data-ad-carte]').first().waitFor({ timeout: 60000 }).catch(() => {}); dit((await lu()).cols === '3', 'G1 la grille revient après un rechargement');
    }
    dit(!o.erreurs.length, 'aucune erreur de page', o.erreurs.slice(0, 2)); await o.ctx.close();
    }
    if (PARTIES.includes('sites')) {
      // (29 déc., Julien) L'espace d'un site ne montre QUE ses annonces : la liste mêlée n'existe qu'HORS espace. On sert donc l'écran sans
      // espace (la seule ligne remplacée dans le morceau servi) ; si elle n'est pas trouvée, S0 rougit : jamais un vert sur un autre écran.
      const b = N.base({ ebay: true }); let ote = 0;
      const dist = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), avant = P.srv.listeners('request');
      P.srv.removeAllListeners('request');
      P.srv.on('request', (q, r) => { const m = /^\/assets\/(AnnoncesEgalite[\w-]*\.js)/.exec(q.url); if (!m) return avant.forEach((f) => f.call(P.srv, q, r));
        const t = fs.readFileSync(path.join(dist, 'assets', m[1]), 'utf8').replace(/\([\w$]+\(\)\.espace\s*\|\|\s*\{\}\)\.site\s*\|\|\s*(""|``|'')/, () => { ote++; return '""'; });
        r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); r.end(t); });
      const o = await J.ouvrir(P, nav, { W: 390, b }), pg = o.pg;
      await pg.evaluate(() => { try { localStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
      await pg.goto(O + '/?tab=annonces', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(pg);
      await pg.locator('[data-ens-sites*="ebay"]').first().waitFor({ timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(1500);
      dit(ote > 0, 'S0 l’écran est bien servi hors de l’espace d’un site', ote);
      const lu = () => pg.evaluate(() => [...document.querySelectorAll('[data-ad-v4] [data-eg-article]')].filter((x) => x.getClientRects().length).map((x) => { const c = x.querySelector('[data-ens-sites]'), k = x.getBoundingClientRect(), l = c ? [...c.querySelectorAll('.ens-av-site')].map((y) => y.getBoundingClientRect()) : [], t = c && c.querySelector('.ens-cpt-t').getBoundingClientRect();
        return { s: c ? c.getAttribute('data-ens-sites') : '', logos: c ? [...c.querySelectorAll('.ens-av-site [data-site]')].map((y) => y.getAttribute('data-site')).join() : '', w: l.length ? Math.min(...l.map((y) => y.width)) : 0, dehors: !t || t.right > k.right + .5 || t.width < 12 }; }));
      for (const vue of ['liste', 'grille']) { if (vue === 'grille') await toucher(pg, '[data-ad-vue-bascule]', 1200); const l = await lu(); await cap(pg, '11-sites-' + vue);
        dit(l.length > 3 && l.every((x) => x.s && x.logos === x.s.split(',').slice(0, 2).join() && x.w >= 14), `S1 ${vue} : ${l.length} annonces, le logo du site sur chaque compte`, l.slice(0, 3));
        dit(new Set(l.flatMap((x) => x.s.split(','))).size > 1, `S1 ${vue} : Vinted et eBay mêlés`); dit(l.length && l.every((x) => !x.dehors), `S1 ${vue} : aucun compte ne sort de sa carte`, l.filter((x) => x.dehors).slice(0, 3)); }
      dit(!o.erreurs.length, 'aucune erreur de page', o.erreurs.slice(0, 2)); await o.ctx.close(); P.srv.removeAllListeners('request'); avant.forEach((f) => P.srv.on('request', f));
    }
    if (PARTIES.includes('volume')) {
      const o2 = await ouvrir(nav, N.base({ n: 1000 }), { vrm_annonces_vue_tel: 'grille' }); await cap(o2.pg, '10-grille-1000');
      const r = await o2.pg.evaluate(async () => { const l = []; let trous = 0, monte = 0; let s = document.querySelector('[data-ad-carte]'); while (s && !(s.scrollHeight > s.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; s = s || document.scrollingElement; let t0 = performance.now(); for (let i = 0; i < 60; i++) { s.scrollBy(0, 700); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); const t = performance.now(); l.push(t - t0); t0 = t; const c = [...document.querySelectorAll('[data-ad-carte]')].map((x) => x.getBoundingClientRect()); monte = Math.max(monte, c.length); if (s.scrollTop + 700 < s.scrollHeight - 1400 && !c.some((q) => q.top < 420 && q.bottom > 380)) trous++; } l.sort((a, b) => a - b); return { trous, monte, med: Math.round(l[30]), p95: Math.round(l[57]), y: Math.round(s.scrollTop) }; });
      dit(r.y > 10000 && r.monte > 0 && r.monte <= 60 && r.trous === 0, `G2 1 000 annonces : au plus ${r.monte} cases montées, aucun trou (${r.y} px ; image médiane ${r.med} ms, 95 % ${r.p95} ms)`, r);
      if (await toucher(o2.pg, '[data-af-filtrer]', 1800)) { const f = await o2.pg.evaluate(() => new Promise((ok) => { const e = [...document.querySelectorAll('[data-af-section="marque"] [data-af-valeur]')][0]; if (!e) return ok(null); const n = e.getAttribute('data-af-n'), v = document.querySelector('[data-ad-v4-voir]'), t = performance.now(); e.click(); const g = () => { if (v.getAttribute('data-ad-v4-voir') === n || performance.now() - t > 4000) ok({ n, vu: v.getAttribute('data-ad-v4-voir'), ms: Math.round(performance.now() - t) }); else requestAnimationFrame(g); }; g(); })); dit(f && f.vu === f.n && f.ms < 700 * MACHINE, `F3 à 1 000 annonces, « Voir ${f && f.vu} » en ${f && f.ms} ms`, f); }
      await o2.ctx.close();
    }
  } catch (e) { rouges++; console.log('  ❌ le banc a cassé — ' + String(e && e.message).slice(0, 300)); }
  await nav.close(); console.log(`\n${rouges ? '❌' : '✅'} annonces-ensemble : ${verts} vert(s), ${rouges} rouge(s) — ${SORTIE}`); process.exit(rouges ? 1 : 0);
})();
