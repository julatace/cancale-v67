// BANC argent-fiche-achats (17 déc., revue « Améliore tout ») — le jeu « comme Julien » (_comme-julien.cjs : ses comptes, dont deux
// sans ventes lues), en SOMBRE, à 390 et à 1512. Ce qu'il juge (des attributs et des mesures, jamais un libellé seul) :
//   A1 Argent : les pilules Mois · Année · Déclarer à la MÊME hauteur dans les trois vues (Déclarer sautait de 34 px) ;
//   A2 Argent : aucun « sans <pseudo> » brut sous un chiffre (le manque est dit « N comptes pas lus ») ;
//   A3 Argent : un graphique pas calculé parce que des comptes ne sont pas lus ne dit pas « Ouvre Ventes une fois » (Ventes ouvert) ;
//   A4 Argent : un « — » en héros porte SA raison visible (`data-arg-raison`), pas un trou ;
//   A5 Année : la rangée « Vendu » (`data-arg-panneau="vendu"`), comme Mois ;
//   A6 Mois : le bas d'Argent est UNE liste groupée (un fond), « Partager mon mois » dedans, aligné sur les autres rangées ;
//   F1 fiche (390) : la photo n'est plus une pilule (rayon ≤ 24) ;  F2 le N° une seule fois (plaque, pas de ligne « N° 96 » en plus) ;
//   F3 le « ⋯ » se voit (contraste de l'icône ≥ 3 sur son rond) ;  F4 le compte du site entier (pas coupé) ;
//   F5 « Achat — » ouvre la saisie du prix d'achat (un champ dans la feuille) ;
//   H1 Achats (390) : les cases rondes comme les pilules de Ventes (rayon ≥ 22) ;  H2 sans photo : la vignette grise de Ventes ;
//   H3 Achats (1512) : « Contenu pas encore lu » entier ;  H4 « À retirer · 3 » au bord des cartes (≤ 6 px) ;
//   A7 « N comptes pas lus » écrit UNE fois par vue ;  A8 un compte exclu ni compté ni nommé ;  A9 pas de « — » seul sous le titre du graphique.
// Usage : BANC_DIST=<dist> node scripts/bancs/argent-fiche-achats.cjs   (BANC_LARGEUR=390|1512 pour une seule largeur)
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS_DIR || path.join(os.tmpdir(), 'banc-argent-fiche-achats'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (v, m, d) => { if (v) { ok++; console.log('✅', m); } else { ko++; console.log('❌', m, d !== undefined ? JSON.stringify(d).slice(0, 400) : ''); } };
const LARGEURS = process.env.BANC_LARGEUR ? [Number(process.env.BANC_LARGEUR)] : [390, 1512];

const aller = async (pg, tab, ms) => { await pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await P.pret(pg); await pg.waitForTimeout(ms); };
const cliquer = async (pg, sel, ms) => { await pg.locator(sel).first().click({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(ms); };
const yPilules = (pg) => pg.evaluate(() => [...document.querySelectorAll('.vrm-main [data-section]')].filter((e) => e.getClientRects().length)
  .map((e) => ({ s: e.getAttribute('data-section'), y: Math.round(e.getBoundingClientRect().top) })));
// (17 déc., revue du coordinateur) Combien de fois « N comptes pas lus » se LIT à l'écran (texte rendu : un « Pourquoi ? » fermé ne compte pas).
const foisPasLus = (pg) => pg.evaluate(() => ((document.querySelector('.vrm-main') || document.body).innerText.match(/\d+\s+comptes?\s+pas\s+lus?/gi) || []).length);
const lum = (rgb) => { const m = String(rgb).match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map((x) => { x = Number(x) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const cx = J.contexte(W);
      let o;
      try {
        o = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b: J.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: cx ? { ...cx, deviceScaleFactor: 1 } : null });
        const pg = o.pg;
        // Ventes d'abord : « ouvre Ventes une fois » ne doit plus rien vouloir dire ensuite.
        await aller(pg, 'ventes', 9000);
        await aller(pg, 'compta', 8000);
        await pg.screenshot({ path: path.join(SHOTS, `${W}-mois.png`) });
        const mois = await pg.evaluate(() => {
          const main = document.querySelector('.vrm-main') || document.body;
          const txt = main.innerText;
          const heros = document.querySelector('[data-arg-heros]');
          const inconnu = !!document.querySelector('[data-arg-heros-inconnu]') || (heros && /^—/.test(heros.textContent.trim()));
          const raison = document.querySelector('[data-arg-raison]');
          const vide = [...document.querySelectorAll('.n-v4a-gr-vide')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim());
          const replis = document.querySelector('[data-argent-vue="resume"] #compta-detail > .vrm-compta-replis');
          const partage = document.querySelector('[data-partage-entree]');
          const s = replis ? getComputedStyle(replis) : null;
          const lignes = replis ? [...replis.querySelectorAll(':scope > details > summary, :scope > .vrm-compta-repli-slot > button')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().left)) : [];
          // les montants des rangées d'Argent (listes et panneaux) : une seule écriture, « 1 467,00 € » (jamais « 1 467 € » à côté de « 28,00 € »)
          const montants = [...document.querySelectorAll('[data-arg-panneau], .n-v4a-liste')].filter((e) => e.getClientRects().length)
            .flatMap((e) => (e.innerText.match(/[\d\u00a0\u202f ]+(?:,\d+)?\s?€/g) || []).map((m) => m.trim()));
          return { montants, sans: (txt.match(/sans (boutique_runner|stock_baskets)/g) || []), inconnu, raison: raison && raison.getClientRects().length ? raison.textContent.trim() : '', vide,
            fond: s ? s.backgroundColor : '', partageDedans: !!(replis && partage && replis.contains(partage)), lignes };
        });
        dit(mois.montants.length > 0 && mois.montants.every((m) => /,\d\d\s?€$/.test(m)), `P1 ${W} : les montants des rangées d'Argent s'écrivent avec leurs centimes`, mois.montants);
        dit(mois.sans.length === 0, `A2 ${W} : aucun « sans <pseudo> » sous un chiffre d'Argent`, mois.sans);
        dit(mois.vide.every((t) => !/Ouvre Ventes/i.test(t)), `A3 ${W} : le graphique pas calculé ne dit pas « Ouvre Ventes une fois » (Ventes ouvert)`, mois.vide);
        dit(!mois.inconnu || mois.raison.length > 0, `A4 ${W} : un « — » en héros porte sa raison visible`, { inconnu: mois.inconnu, raison: mois.raison });
        dit(/rgb/.test(mois.fond) && !/rgba\(0, 0, 0, 0\)/.test(mois.fond) && mois.partageDedans && mois.lignes.length >= 2 && Math.max(...mois.lignes) - Math.min(...mois.lignes) <= 1,
          `A6 ${W} : le bas d'Argent = une liste groupée, « Partager mon mois » dedans, rangées alignées`, mois);
        const nM = await foisPasLus(pg);
        dit(nM === 1, `A7 ${W} : Mois dit « N comptes pas lus » UNE fois (§7 : une phrase par écran)`, nM);
        const loneTiret = await pg.evaluate(() => [...document.querySelectorAll('[data-arg-graphe-rien] .n-v4a-gr-total b[data-v4-inconnu]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').length);
        dit(loneTiret === 0, `A9 ${W} : « Ventes finalisées en … » n'est pas suivi d'un « — » seul`, loneTiret);
        const yM = await yPilules(pg);
        await cliquer(pg, '.vrm-main [data-section="annee"]', 2500);
        await pg.screenshot({ path: path.join(SHOTS, `${W}-annee.png`) });
        const yA = await yPilules(pg);
        const vendu = await pg.evaluate(() => !!document.querySelector('[data-arg-panneau="vendu"]'));
        const nA = await foisPasLus(pg);
        dit(nA === 1, `A7 ${W} : Année dit « N comptes pas lus » UNE fois`, nA);
        dit(vendu, `A5 ${W} : Année montre la rangée « Vendu » comme Mois`);
        await cliquer(pg, '.vrm-main [data-section="declarer"]', 4000);
        await pg.screenshot({ path: path.join(SHOTS, `${W}-declarer.png`) });
        const yD = await yPilules(pg);
        const y = (l, s) => (l.find((x) => x.s === s) || {}).y;
        const ys = [y(yM, 'resume'), y(yA, 'annee'), y(yD, 'declarer'), y(yD, 'resume')].filter((v) => v != null);
        dit(ys.length >= 3 && Math.max(...ys) - Math.min(...ys) <= 1, `A1 ${W} : les pilules d'Argent à la même hauteur (Mois, Année, Déclarer)`, { yM, yA, yD });

        if (W < 760) {
          // ── La fiche d'un article (Annonces) ──
          await aller(pg, 'annonces', 12000);
          await cliquer(pg, '.vrm-main .n-ar-corps > button.n-ar-ouvrir', 5000);
          await pg.screenshot({ path: path.join(SHOTS, `${W}-fiche.png`) });
          const f = await pg.evaluate(() => {
            const vis = (e) => !!(e && e.getClientRects().length);
            const photo = document.querySelector('.n-v4f-photo');
            const plaque = document.querySelector('[data-fiche-grand-num]');
            const avant = [...document.querySelectorAll('.n-v4f [data-pourquoi-raison="avant"]')].filter(vis).map((e) => e.textContent.trim());
            const plus = document.querySelector('[data-fd-v4-plus]');
            const svg = plus && plus.querySelector('svg');
            const cs = svg ? getComputedStyle(svg) : null;
            const coul = cs ? (cs.stroke && cs.stroke !== 'none' ? cs.stroke : cs.fill && cs.fill !== 'none' ? cs.fill : cs.color) : '';
            const comptes = [...document.querySelectorAll('[data-fd-site-compte]')].filter(vis).map((e) => ({ t: e.textContent, coupe: e.scrollWidth > e.clientWidth + 1 }));
            // la taille PEINTE d'un point du « ⋯ » (le cercle et son trait, ou le seul trait d'un « h.01 »), en px à l'écran
            let point = 0;
            if (svg) { const k = svg.getBoundingClientRect().width / 24, sw = parseFloat(cs.strokeWidth) || 0, c = svg.querySelector('circle');
              point = Math.round(((c ? 2 * parseFloat(c.getAttribute('r')) : 0) + sw) * k * 10) / 10; }
            const prixEl = [...document.querySelectorAll('.n-v4f *')].find((e) => e.children.length === 0 && /€/.test(e.textContent) && e.getClientRects().length);
            return { prix: prixEl ? prixEl.textContent.trim() : '', point, rayon: photo ? parseFloat(getComputedStyle(photo).borderTopLeftRadius) : null, plaque: vis(plaque), avant,
              plusFond: plus ? getComputedStyle(plus).backgroundColor : '', plusIcone: coul, svgL: svg ? Math.round(svg.getBoundingClientRect().width) : 0, comptes };
          });
          dit(/^\d[\d\u00a0\u202f ]*,\d\d\s?€$/.test(f.prix), `P2 ${W} : le prix de la fiche s'écrit comme les listes (« 40,00 € »)`, f.prix);
          dit(f.rayon != null && f.rayon <= 24, `F1 ${W} : la photo de la fiche n'est pas une pilule (rayon ≤ 24)`, f.rayon);
          dit(!(f.plaque && f.avant.length), `F2 ${W} : le N° une seule fois (la plaque, sans ligne « N° … » redite)`, f.avant);
          const lf = lum(f.plusFond), li = lum(f.plusIcone);
          const contraste = lf != null && li != null ? (Math.max(lf, li) + 0.05) / (Math.min(lf, li) + 0.05) : 0;
          dit(f.svgL >= 14 && f.point >= 2.5 && contraste >= 3, `F3 ${W} : le « ⋯ » de la fiche se voit (points de ${f.point} px, contraste ${contraste.toFixed(2)})`, f);
          dit(f.comptes.length > 0 && f.comptes.every((c) => !c.coupe && c.t.trim()), `F4 ${W} : le compte de chaque site s'écrit en entier`, f.comptes);
          const aAchat = await pg.locator('[data-fd-fait="achat"]').count();
          if (aAchat) {
            await cliquer(pg, '[data-fd-fait="achat"]', 2500);
            await pg.screenshot({ path: path.join(SHOTS, `${W}-fiche-achat.png`) });
            const champ = await pg.evaluate(() => { const c = document.querySelector('[data-fd-fait-champ]'); return !!(c && c.getClientRects().length); });
            dit(champ, `F5 ${W} : « Achat — » ouvre la saisie du prix d'achat (un champ)`);
          } else dit(false, `F5 ${W} : la case « Achat » de la fiche est introuvable`);
        }

        // ── Achats ──
        await aller(pg, 'achats', 9000);
        await cliquer(pg, '[data-av3-tuile="retirer"], [data-av-pastille="retirer"]', 1500);
        await pg.screenshot({ path: path.join(SHOTS, `${W}-achats.png`) });
        const a = await pg.evaluate(() => {
          const vis = (e) => !!(e && e.getClientRects().length);
          const cases = [...document.querySelectorAll('.av3-tel [data-av3-tuile]')].filter(vis).map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius));
          const sans = [...document.querySelectorAll('.av3-sans-photo')].filter(vis).map((e) => { const v = e.querySelector('.n-v4-vig'); return v ? getComputedStyle(v).backgroundColor : 'aucune vignette'; });
          const pasLu = [...document.querySelectorAll('.av3-ordi [data-av-pas-lu-texte]')].filter(vis).map((e) => { const l = e.closest('.n-v3-ligne-sous, .n-v3-ligne-sous2'); const r = e.getBoundingClientRect(), rl = l ? l.getBoundingClientRect() : r; return { coupe: !!l && (r.right > rl.right + 1 || l.scrollWidth > l.clientWidth + 1) }; });
          const ordi = document.querySelector('.av3-ordi');
          const lab = ordi && ordi.querySelector('[data-av4-groupe] .n-v4-lab');
          const liste = ordi && ordi.querySelector('.n-v3-liste');
          return { cases, sans, pasLu, ecartLab: lab && liste ? Math.round(lab.getBoundingClientRect().left - liste.getBoundingClientRect().left) : null };
        });
        if (W < 760) {
          dit(a.cases.length === 4 && a.cases.every((r) => r >= 22), `H1 ${W} : les cases d'Achats rondes comme les pilules de Ventes`, a.cases);
          dit(a.sans.length > 0 && a.sans.every((c) => /rgb/.test(c) && !/rgba\(0, 0, 0, 0\)/.test(c)), `H2 ${W} : un colis sans photo a la vignette grise de Ventes`, a.sans);
        } else {
          dit(a.pasLu.length > 0 && a.pasLu.every((x) => !x.coupe), `H3 ${W} : « Contenu pas encore lu » s'écrit en entier`, a.pasLu);
          dit(a.ecartLab != null && Math.abs(a.ecartLab) <= 6, `H4 ${W} : « À retirer · 3 » au bord des cartes`, a.ecartLab);
          dit(a.sans.length > 0 && a.sans.every((c) => /rgb/.test(c) && !/rgba\(0, 0, 0, 0\)/.test(c)), `H2 ${W} : un colis sans photo a la vignette grise de Ventes`, a.sans);
        }
        dit(o.erreurs.length === 0, `${W} : aucune erreur de page`, o.erreurs.slice(0, 2));
      } catch (e) { dit(false, `${W} : ouverture`, String(e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
    // A8 · un compte EXCLU (vinted_accounts_hidden) n'est jamais compté ni nommé parmi les « pas lus » (CLAUDE.md §5).
    if (LARGEURS.includes(390)) {
      let o;
      try {
        const cx = J.contexte(390);
        // (le réglage est synchronisé : la ligne `main` du nuage le porte, le localStorage seul serait remplacé au chargement)
        const bx = J.base(); const mainX = (bx.main || []).find((r) => r.id === 'main');
        if (mainX) mainX.data = { ...mainX.data, vinted_accounts_hidden: ['3150000011'] }; else throw new Error('pas de ligne main dans le jeu');
        o = await P.ouvrir(nav, { W: 390, sombre: true, dsf: 1, b: bx, url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls({ vinted_accounts_hidden: JSON.stringify(['3150000011']) }), vignette: J.vignette, contexte: cx ? { ...cx, deviceScaleFactor: 1 } : null });
        await aller(o.pg, 'ventes', 9000);
        await aller(o.pg, 'compta', 8000);
        await o.pg.evaluate(() => { for (const d of document.querySelectorAll('[data-arg-pas-lus-noms]')) d.open = true; });
        await o.pg.waitForTimeout(300);
        await o.pg.screenshot({ path: path.join(SHOTS, '390-mois-exclu.png') });
        const x = await o.pg.evaluate(() => { const r = document.querySelector('[data-arg-pas-lus]'), q = document.querySelector('[data-arg-pas-lus-noms]');
          return { n: r ? r.getAttribute('data-arg-pas-lus') : null, noms: q ? q.getAttribute('data-arg-pas-lus-noms') : null, nomme: /boutique_runner/.test((document.querySelector('.vrm-main') || document.body).innerText) }; });
        dit(x.n === '1' && x.noms === 'stock_baskets' && !x.nomme, 'A8 390 : un compte exclu n’est ni compté ni nommé parmi les « pas lus » (1 · stock_baskets)', x);
      } catch (e) { dit(false, 'A8 390 : ouverture', String(e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
