require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  ACHATS : LA LISTE TOUJOURS, LA MARQUE KOPS, DES BOUTONS D'UNE SEULE FORME, L'ACHAT HORS PLATEFORME GUIDÉ (20 déc. 2026)
//  Julien : « Il y a photo et liste… laisse en liste tout le temps. Mais pas de photo », « Essaye de mettre le logo cops »,
//  « Essaye de faire tout le temps un peu les mêmes boutons », « Les boutons arrondis comme ça, j'aime pas trop »,
//  « Achat hors plateforme… doit être beaucoup mieux accompagné », « mes favoris eBay, tout en bas [d'Achats], je sais pas pourquoi ».
//  Base INVENTÉE (dépôt public) « comme Julien » (_comme-julien.cjs : sombre, 3 comptes Vinted) + 3 achats lus sur Kops (2 comptes
//  d'achat), 1 sur V-Tools, 2 achats hors plateforme saisis. Une vieille préférence « photos » / « tableau » est posée exprès.
//  Mesures RENDUES (data-*, styles calculés), 1512 sombre et 390 sombre :
//    B1 aucun choix « Photos · Liste » (ni capsule, ni rangée du ⋯) ;
//    B2 la LISTE toujours : le tableau à l'ordinateur, des rangées pleine largeur au téléphone (vieille préférence ignorée) ;
//    B3 la pilule Kops porte SA marque (svg), son nombre, aria-label « Kops… », pas le mot écrit ;
//    B4 sites, cases (En cours…), « Comptes », tri, Calculette, Relier, Hors plateforme : MÊME hauteur, MÊME rayon (≤ 12, jamais
//       une capsule), même taille et famille de police ; les choisis : même fond (pas blanc), même encre, gras, une diode ;
//    B5 « Ajouter un achat hors plateforme » visible ; la feuille : la phrase « pourquoi », 6 étapes dans l'ordre
//       Photo · Ce que c'est · Prix payé · Date · Où · Reçu ; un achat saisi est dans la liste avec la marque « Hors plateforme » ;
//    B6 les favoris eBay ne sont plus dans Achats ;
//    B7 « À retirer » : la case choisie et le geste « Codes » sont des tuiles (jamais une capsule blanche) ;
//    B8 « En route », « Terminés » : le nombre de l'onglet = la somme des groupes ; aucun groupe ne reprend son nom avec un autre nombre ;
//    B9 le statut du reçu (« Pas de reçu ») a sa ligne, entier — jamais « Pas … » au bout de la ligne prix · compte.
//    B10 le bouton « Mode relais » (ordinateur) : la même tuile, rayon ≤ 12, jamais une capsule — sous « À retirer » (DOM des bancs)
//       ET (B10 bis) dans le design actuel, sur la carte des codes gardés quand la base ne répond plus.
//  `SHOTS=` les captures. `VUES=1512` ou `VUES=390` pour une seule largeur.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const { ouvrir, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-boutons');
fs.mkdirSync(SHOTS, { recursive: true });
const LARG = String(process.env.VUES || '1512,390').split(',').map((x) => Number(x.trim())).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600e3, JOUR = 24 * H;
const iso = (d) => new Date(Date.now() + d).toISOString();
const KC = [{ pseudo: 'achat_lea', id: '900000101' }, { pseudo: 'achat_tom', id: '900000102' }];
const VC = [{ pseudo: 'vt_sam', id: '900000201' }];
const AK = [
  { tx: '7100000001', items: ['71000011'], titre: 'Nike Dunk Low Panda 42', compte: 'achat_lea', prixC: 6500, totalC: 7020, statutCode: 300, j: 1 },
  { tx: '7100000002', items: ['71000012'], titre: 'Adidas Samba OG 41', compte: 'achat_lea', prixC: 5200, totalC: 5690, statutCode: 300, j: 3 },
  { tx: '7100000003', items: ['71000013'], titre: 'New Balance 550 43', compte: 'achat_tom', prixC: 4800, totalC: 5300, statutCode: 300, j: 2 },
];
const AV = [{ tx: '7200000001', items: ['72000011'], titre: 'Asics Gel-Kayano 14 44', compte: 'vt_sam', prixC: 7000, totalC: 7600, statutCode: 300, j: 2 }];
const jour = (d) => new Date(Date.now() - d * JOUR).toISOString().slice(0, 10);
// Deux achats hors plateforme INVENTÉS : l'un avec SON prix tapé, l'autre sans (rien n'est deviné : pas de prix affiché).
const HORS = [
  { id: 'hp_demo_1', title: 'Puma Suede brocante 42', price: '18', date: jour(4), source: 'Brocante' },
  { id: 'hp_demo_2', title: 'Converse Chuck 70 dépôt-vente 41', price: '', date: jour(9), source: 'Dépôt-vente' },
];
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = J.base();
  const tiers = (code, achats, comptes) => b.rows.push({ id: `harvest_${UID}_achats_tiers_${code}`, data: { type: 'achats_tiers', outil: code, v: 1, capturedAt: iso(-H), n: achats.length,
    nComptes: comptes.length, achats: Object.fromEntries(achats.map((a) => ['tx:' + a.tx, { ...a, commandee: iso(-a.j * JOUR), photo: photo(a.tx), devise: 'EUR' }])),
    comptes: Object.fromEntries(comptes.map((c) => ['id:' + c.id, { pseudo: c.pseudo, id: c.id, etat: '' }])), ecartes: {} } });
  tiers('t3', AK, KC); tiers('t2', AV, VC);
  b.main[0].data.vinted_offvinted_buys = HORS;
  return b;
}
async function monter(nav, W) {
  const o = await ouvrir(nav, { W, sombre: true, dsf: W < 600 ? 2 : 1, b: baseApp(), url: '/?tab=achats', vignette: J.vignette, contexte: J.contexte(W),
    ls: J.ls({ vinted_offvinted_buys: JSON.stringify(HORS) }) });
  await o.pg.addInitScript(() => { try {
    localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_filtres_achats'); localStorage.removeItem('vrm_achats_onglet');
    // Les vieilles préférences d'affichage (avant le 20 déc.) : elles ne doivent plus rien changer.
    localStorage.setItem('vrm_achats_rangees', 'photos'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue_tel_v3', '1');
  } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
// Le dessin calculé d'un contrôle (le bouton lui-même ; une pilule à menu : sa boîte).
const dessin = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width > 0).map((e) => {
  const s = getComputedStyle(e), r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after');
  const choisi = e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.classList.contains('is-actif');
  return { sel, txt: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24), h: Math.round(r.height), rayon: parseFloat(s.borderTopLeftRadius) || 0, fs: s.fontSize, ff: s.fontFamily.split(',')[0],
    fond: s.backgroundColor, encre: s.color, poids: s.fontWeight, choisi, diode: a.content !== 'none' && a.content !== 'normal' && parseFloat(a.height) > 0 && parseFloat(a.width) > 0 };
}), sel);
const clair = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return false; const [r, g, b] = m.map(Number); return (r + g + b) / 3 > 200; };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) {
      const tel = W < 600;
      console.log(`\n── Achats · ${W} · sombre · comme Julien`);
      const { ctx, pg, erreurs } = await monter(nav, W);
      const vu = await attendre(pg, () => !!document.querySelector('[data-fsc-site="kops"]') && !!document.querySelector('[data-av3-page]'), 50000);
      if (!vu) { await pg.screenshot({ path: path.join(SHOTS, `rate-${W}.png`) }); dit(false, `écran Achats rendu (${W})`); await ctx.close(); continue; }
      await pg.waitForTimeout(1500);
      const ouvrirPlus = async () => { await pg.locator(tel ? '[data-n-coque-plus]:visible' : '[data-ach-plus]:visible').first().click(); await attendre(pg, () => !!document.querySelector('[data-ach-plus-feuille]'), 10000); await pg.waitForTimeout(600); };
      const fermer = async () => { for (let i = 0; i < 3; i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(350); } };

      // B7 « À retirer » : la case choisie et le geste « Codes » sont de la même famille (pas de capsule blanche).
      await pg.locator('[data-av3-tuile="retirer"]:visible').first().click().catch(() => {}); await pg.waitForTimeout(900);
      const codes = await dessin(pg, '[data-achats-tete-codes]');
      const caseR = (await dessin(pg, tel ? '.av3-v4 .stc-b .stc-puce' : '.av3-outils .n-v3-compteur')).find((d) => d.choisi);
      dit(codes.length === 1 && !clair(codes[0].fond) && codes[0].rayon >= 8 && codes[0].rayon <= 12 && caseR && !clair(caseR.fond) && caseR.diode && caseR.rayon === codes[0].rayon,
        `B7 « À retirer » : la case choisie et « Codes » en tuile (rayon ${codes[0] && codes[0].rayon}, fond ${codes[0] && codes[0].fond})`, { codes, caseR });
      await pg.screenshot({ path: path.join(SHOTS, `achats-retirer-${W}.png`) });
      // B8 UNE règle, UN nombre (20 déc., revue) : dans « En route » et « Terminés », la somme des groupes de la liste = le nombre de
      // l'onglet, et aucun groupe ne reprend le NOM de l'onglet avec un autre nombre (« En route 16 » / « En route · 12 »).
      for (const cas of ['route', 'termines']) {
        await pg.locator(`[data-av3-tuile="${cas}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(900);
        const r = await pg.evaluate((cas) => { const t = [...document.querySelectorAll(`[data-av3-tuile="${cas}"]`)].find((e) => e.getClientRects().length);
          const nom = t ? ((t.querySelector('.n-v3-compteur-l, .stc-puce-lib') || {}).textContent || '').trim() : '';
          const g = [...document.querySelectorAll('[data-av-groupe-n]')].filter((e) => e.getClientRects().length).map((e) => ({ n: Number(e.getAttribute('data-av-groupe-n')), txt: e.textContent.trim() }));
          return { tab: t ? Number(t.getAttribute('data-av-n')) : null, nom, g }; }, cas);
        const somme = r.g.reduce((a, x) => a + x.n, 0);
        const memeNom = r.g.filter((x) => r.nom && x.txt.toLowerCase().startsWith(r.nom.toLowerCase()) && x.n !== r.tab);
        dit(r.tab != null && r.g.length > 0 && somme === r.tab && !memeNom.length, `B8 « ${r.nom} » : onglet ${r.tab} = somme des groupes ${somme} (${r.g.map((x) => x.txt).join(' + ')})`, r);
      }
      await pg.screenshot({ path: path.join(SHOTS, `achats-en-route-${W}.png`) }).catch(() => {});
      // B1 + B2 (la case « En route » : des achats en liste, quel que soit l'onglet ouvert d'abord)
      await pg.locator('[data-av3-tuile="route"]:visible').first().click().catch(() => {}); await pg.waitForTimeout(900);
      const vue = await pg.evaluate(() => ({ choix: [...document.querySelectorAll('[data-av-vue], [data-av-vue-choix], .av3-vue, .vrm-achats-vue')].filter((e) => e.getClientRects().length).length,
        table: !!document.querySelector('.av3-tt[role="table"] [data-av-tt-rangee]'),
        rangees: [...document.querySelectorAll('[data-av-tuile]')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }),
        attr: [...document.querySelectorAll('[data-av-rangees]')].map((e) => e.getAttribute('data-av-rangees')) }));
      dit(vue.choix === 0, `B1 aucun choix « Photos · Liste » sur l'écran (${vue.choix})`, vue);
      if (tel) dit(vue.rangees.length > 0 && vue.rangees.every(([w, h]) => w >= W * 0.75 && h <= 130), `B2 téléphone : des rangées pleine largeur (${vue.rangees.length}), malgré « tableau » retenu`, vue.rangees.slice(0, 6));
      else dit(vue.table && vue.attr.length > 0 && vue.attr.every((a) => a === 'liste'), `B2 ordinateur : le tableau, malgré « photos » retenu (${vue.attr.join(',')})`, vue);
      await pg.screenshot({ path: path.join(SHOTS, `achats-${W}.png`) });
      // B9 le statut du reçu (« Pas de reçu »…) a SA ligne, jamais coupé, jamais au bout de la ligne prix · compte (20 déc., revue).
      const men = await pg.evaluate(() => [...document.querySelectorAll('[data-av-mention-ligne]')].filter((e) => e.getClientRects().length).map((e) => ({ coupe: e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > (e.closest('[data-av-tuile]') || document.body).getBoundingClientRect().right + 1, dansMeta: !!e.closest('[data-tt-meta]') })));
      const metaCoupe = await pg.evaluate(() => [...document.querySelectorAll('[data-av-tuile] [data-tt-meta]')].filter((e) => e.getClientRects().length && e.querySelector('[data-mentor-mention]')).length);
      dit(men.length > 0 && men.every((m) => !m.coupe && !m.dansMeta) && metaCoupe === 0, `B9 statut du reçu sur sa ligne, entier (${men.length} rangées)`, { men: men.slice(0, 4), metaCoupe });
      if (tel) { await ouvrirPlus(); await pg.screenshot({ path: path.join(SHOTS, `achats-plus-${W}.png`) });
        const ligneVue = await pg.evaluate(() => !!document.querySelector('[data-ach-plus-feuille] [data-av-vue-choix], [data-ach-plus-feuille] [data-ach-geste="liste"]'));
        dit(!ligneVue, 'B1 la feuille du ⋯ n’a plus de rangée « Liste »'); }

      // B3
      const kops = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-fsc-site="kops"]')].find((x) => x.getClientRects().length); if (!e) return null;
        const m = e.querySelector('[data-marque-site="kops"] svg, svg[data-marque-site="kops"]'); const nom = e.querySelector('.n-fsc-nom');
        return { marque: !!(m && m.getBoundingClientRect().width >= 12), label: e.getAttribute('aria-label') || '', n: (e.querySelector('.n-fsc-n, [data-fsc-n]') || {}).textContent || e.textContent.replace(/\D/g, ''),
          motVisible: !!(nom && nom.getClientRects().length && getComputedStyle(nom).display !== 'none' && nom.getBoundingClientRect().width > 4) }; });
      dit(kops && kops.marque && /^kops/i.test(kops.label) && /3/.test(kops.n) && !kops.motVisible, 'B3 la pilule Kops : sa marque, son nombre, aria-label « Kops », pas le mot', kops);
      await pg.locator('[data-fsc-site="kops"]:visible').first().screenshot({ path: path.join(SHOTS, `pilule-kops-${W}.png`) }).catch(() => {});

      // B4 — une forme : à l'ordinateur tout est sur l'écran ; au téléphone, les cases sur l'écran, sites et Comptes dans la feuille du ⋯.
      if (tel) await fermer();
      let D = [];
      if (tel) { D = D.concat(await dessin(pg, '.av3-v4 .stc-b .stc-puce')); await ouvrirPlus(); D = D.concat(await dessin(pg, '[data-ach-plus-feuille] [data-achats-barre] .n-fsc .n-ad-puce')); }
      else D = D.concat(await dessin(pg, '.av3-outils .n-v3-compteur'), await dessin(pg, '[data-achats-barre] .n-fsc .n-ad-puce'), await dessin(pg, '.av3-outils .av3-tri'), await dessin(pg, '[data-ach-titre] .vrm-achats-scan .n-v3-pilule'));
      const tous = D;
      const uniq = (k, l = tous) => [...new Set(l.map((d) => d[k]))];
      const nTypes = uniq('sel', D).length;
      dit(D.length >= (tel ? 8 : 10) && nTypes >= (tel ? 2 : 4), `B4 contrôles mesurés : ${D.length} (${nTypes} sortes)`, D.map((d) => d.sel + ':' + d.txt));
      dit(uniq('h').length === 1, `B4 une seule hauteur (${uniq('h').join(', ')} px)`, tous.map((d) => d.txt + '=' + d.h));
      dit(uniq('rayon').length === 1 && tous.every((d) => d.rayon >= 8 && d.rayon <= 12), `B4 un seul rayon, de carte, jamais une capsule (${uniq('rayon').join(', ')} px)`, tous.map((d) => d.txt + '=' + d.rayon));
      dit(uniq('fs').length === 1 && uniq('ff').length === 1, `B4 une police (${uniq('fs').join(', ')} · ${uniq('ff').join(', ')})`, tous.map((d) => d.txt + '=' + d.fs + '/' + d.ff));
      const ch = D.filter((d) => d.choisi), pas = tous.filter((d) => !d.choisi);
      dit(ch.length >= 2 && uniq('fond', ch).length === 1 && uniq('encre', ch).length === 1 && ch.every((d) => Number(d.poids) >= 700 && d.diode && !clair(d.fond)),
        `B4 choisis (${ch.length}) : même fond (${uniq('fond', ch).join(' | ')}), pas blanc, gras, une diode`, ch);
      dit(pas.length >= 2 && uniq('fond', pas).length === 1 && pas.every((d) => !d.diode && !clair(d.fond)), `B4 non choisis (${pas.length}) : un même fond calme (${uniq('fond', pas).join(' | ')})`, pas);
      await pg.screenshot({ path: path.join(SHOTS, `achats-boutons-${W}.png`) });
      if (!tel) await pg.screenshot({ path: path.join(SHOTS, `achats-tete-${W}.png`), clip: { x: 0, y: 0, width: W, height: 260 } });

      // B6
      const fav = await pg.evaluate(() => document.querySelectorAll('.vrm-main [data-ebay-favoris], .vrm-main [data-ebay-favori]').length);
      dit(fav === 0, `B6 aucun favori eBay dans Achats (${fav})`);

      // B5 — l'achat hors plateforme
      if (tel) { await fermer(); await ouvrirPlus(); }
      const entree = tel ? '[data-ach-plus-feuille] [data-v2-principal="ajouter-achat"]' : '[data-ach-titre] [data-achat-hors-entree]';
      const lbl = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); return e ? (e.getAttribute('aria-label') || e.textContent || '').trim() : null; }, entree);
      dit(!!lbl && /hors plateforme/i.test(lbl), `B5 l'entrée « Ajouter un achat hors plateforme » est visible (« ${lbl} »)`);
      if (lbl) {
        await pg.locator(entree + ':visible').first().click();
        const f = await attendre(pg, () => !!document.querySelector('[data-achat-hors-feuille] [data-achat-hors-etape]'), 15000);
        await pg.waitForTimeout(900);
        const etapes = await pg.evaluate(() => ({ e: [...document.querySelectorAll('[data-achat-hors-feuille] [data-achat-hors-etape]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-achat-hors-etape') + ':' + x.textContent.trim()),
          pourquoi: ((document.querySelector('[data-achat-hors-feuille] [data-achat-hors-pourquoi]') || {}).textContent || '').trim(),
          prix: (document.querySelector('[data-achat-hors-feuille] input[data-champ="prix"]') || {}).value }));
        const ordre = etapes.e.map((x) => x.split(':')[0]).join(',');
        dit(f && ordre === '1,2,3,4,5,6' && /photo/i.test(etapes.e[0]) && /prix/i.test(etapes.e[2]) && /date/i.test(etapes.e[3]) && /où/i.test(etapes.e[4]) && /reçu/i.test(etapes.e[5]),
          `B5 la feuille : 6 étapes dans l'ordre (${etapes.e.join(' · ')})`, etapes);
        dit(/bénéfice/i.test(etapes.pourquoi), `B5 la phrase « pourquoi » (« ${etapes.pourquoi} »)`);
        dit(etapes.prix === '', 'B5 le prix arrive VIDE (jamais deviné)', etapes.prix);
        await pg.screenshot({ path: path.join(SHOTS, `hors-feuille-${W}.png`) });
        await fermer();
      }
      // La liste : les achats saisis sont dans « Terminés », avec la marque.
      await pg.locator('[data-av3-tuile="termines"]:visible').first().click().catch(() => {});
      await pg.waitForTimeout(900);
      // Trouvés par la recherche (la liste longue se lit par morceaux) : « hors plateforme » est un mot de la rangée.
      if (tel) { await pg.locator('[data-av3-chercher]:visible').first().click().catch(() => {}); await pg.waitForTimeout(500); }
      await pg.locator('.av3-outils .av3-cherche input:visible').first().fill('hors plateforme').catch(() => {});
      await pg.waitForTimeout(1200);
      const hors = await pg.evaluate(() => [...document.querySelectorAll('[data-av-tuile-site="hors"]')].filter((e) => e.getClientRects().length).map((e) => ({ cle: e.getAttribute('data-av-tuile'), marque: !!e.querySelector('[data-av-hors]'), txt: e.textContent.replace(/\s+/g, ' ').slice(0, 90) })));
      dit(hors.length === 2 && hors.every((h) => h.marque) && hors.some((h) => /18,00/.test(h.txt)) && hors.some((h) => /Converse/.test(h.txt) && !/€/.test(h.txt)),
        `B5 les 2 achats saisis dans la liste, marqués « Hors plateforme » (le sans-prix sans prix)`, hors);
      const el = await pg.$('[data-av-tuile-site="hors"]'); if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400); }
      await pg.screenshot({ path: path.join(SHOTS, `hors-liste-${W}.png`) });
      // B10 (21 déc., coordinateur) Le bouton « Mode relais » (n-bouton `[data-relais-ouvrir]`) : la tuile d'Achats, rayon ≤ 12, jamais
      // une capsule. Le design actuel d'Achats ne le pose plus à l'ordinateur (on ouvre un code ou « Codes ») ; il vit encore sous
      // « À retirer » dans le DOM des bancs (`vrm_banc_dom_ancien`, src/designV2/reglage.js) : on le mesure là — absent = rouge.
      if (!tel) {
        const p2 = await ctx.newPage();
        await p2.addInitScript(() => { try { localStorage.setItem('vrm_banc_dom_ancien', '1'); } catch (_) {} });
        await p2.goto(new URL('/?tab=achats', pg.url()).href, { waitUntil: 'domcontentloaded' });
        await attendre(p2, () => !!document.querySelector('.n-bouton[data-relais-ouvrir]'), 40000); await p2.waitForTimeout(1200);
        const g = await dessin(p2, '.n-bouton[data-relais-ouvrir]');
        dit(g.length >= 1 && g.every((d) => d.rayon >= 8 && d.rayon <= 12 && !clair(d.fond)),
          `B10 « Mode relais » en tuile (${g.map((d) => d.txt + '=' + d.rayon + 'px').join(', ') || 'absent'})`, g);
        const el2 = await p2.$('.n-bouton[data-relais-ouvrir]'); if (el2) { await el2.scrollIntoViewIfNeeded().catch(() => {}); await p2.waitForTimeout(300); }
        await p2.screenshot({ path: path.join(SHOTS, `mode-relais-${W}.png`) });
        await p2.close();
      }
      dit(!erreurs.length, `aucune erreur de page (${erreurs.length})`, erreurs);
      // B10 bis — le design ACTUEL : la base ne répond plus depuis plus d'une heure (522), l'app rouvre sur la carte des codes gardés (BaseInjoignable →
      // BlocCodesHorsLigne) et son « Mode relais ». Les codes ont été gardés par la visite d'Achats ci-dessus (mêmes stockages).
      if (!tel) {
        await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 522, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>error</html>' }));
        // Une coupure de moins d'une heure se dit par le badge « Hors ligne » seul ; la carte de la panne LONGUE (BaseInjoignable, qui
        // porte les codes gardés) vient après une heure (`vrm_base_ko_depuis`, App.jsx) : la panne a commencé il y a deux heures.
        await pg.evaluate(() => { try { localStorage.setItem('vrm_base_ko_depuis', new Date(Date.now() - 2 * 3600e3).toISOString()); } catch (_) {} });
        await pg.goto(new URL('/?tab=achats', pg.url()).href, { waitUntil: 'domcontentloaded' });
        await attendre(pg, () => !!document.querySelector('[data-codes-hors-ligne] .n-bouton[data-relais-ouvrir]'), 45000); await pg.waitForTimeout(800);
        const g = await dessin(pg, '[data-codes-hors-ligne] .n-bouton[data-relais-ouvrir]');
        const ou = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-codes-hors-ligne]'), texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 120) }));
        dit(g.length === 1 && g[0].rayon >= 8 && g[0].rayon <= 12 && !clair(g[0].fond),
          `B10 bis « Mode relais » de la carte des codes hors ligne (design actuel) en tuile (${g.map((d) => d.rayon + 'px').join(', ') || 'absent'})`, { g, ou });
        const el3 = await pg.$('[data-codes-hors-ligne]'); if (el3) { await el3.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); }
        await pg.screenshot({ path: path.join(SHOTS, `mode-relais-hors-ligne-${W}.png`) });
      }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} achats-boutons : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
