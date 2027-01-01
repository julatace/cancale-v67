require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  LA CHASSE AUX BUGS DU TÉLÉPHONE (10 déc.) — un contrôle par bug corrigé, à 390 px tactile, sombre puis clair.
//  Récit : docs/passation/2026-12-10-bugs-iphone.md. Base de démonstration INVENTÉE (`_base-demo-v4.cjs`), garde réseau.
//    B1 Messages : un pseudo SEUL (sans « · paire ») n'est pas coupé (il était borné à 60 % de la ligne) ;
//    B2 Ventes · En cours : aucune rangée sous « En route · N » ne redit « En route · » (la date était coupée) ;
//    B3 Achats · En cours : le squelette est peint à la gouttière de 22, là où la liste arrive (il était à 44) ;
//    B4 Argent : « À régler · N » n'est plus posé au-dessus de l'écran (il le poussait de 72 px) ; il est dans le « ⋯ » ;
//    B5 Feuilles : le bouton plein porte l'accent teal (30 déc. ; blanc la nuit, encre le jour avant), pas l'ardoise #C9D6E3 ;
//    B6 Fiche d'un achat : aucun bloc « Actions » vide à l'écran.
//  `BANC_DIST=…` pour juger un autre build (avant/après) ; `THEMES=sombre` ; `SHOTS=…` les captures.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { fabriquer: fabriquerVolume } = require('./_base-volume.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter((t) => t && t !== 'aucun');   // `THEMES=aucun` : la base de volume seule
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const att = (pg, ms) => pg.waitForTimeout(ms);
const cap = async (o, theme, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, `390-${theme}-${nom}.png`) }).catch(() => {}); };

async function ouvrir(nav, sombre) {
  const o = await P.ouvrir(nav, { W: 390, sombre, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 },
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  return o;
}
async function aller(o, tab) {   // une navigation interrompue (une feuille qui se referme pousse l'historique) : rejouée une fois
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => o.pg.waitForTimeout(600).then(() => o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' })));
  await P.pret(o.pg); }

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const o = await ouvrir(nav, sombre);
      const v = `390 ${theme}`;
      // Ventes d'abord : il publie ce que lisent Aujourd'hui et Argent (comme chez un vendeur).
      await aller(o, 'ventes');
      // B2 — depuis le 20 déc. « En route » est SA puce (src/natif/ecrans/Ventes.jsx `CASES_V`), plus un groupe sous « À envoyer » : on l'ouvre, et on lit TOUT le
      // texte de chaque rangée (plus seulement sa deuxième ligne).
      await o.pg.locator('[data-colis-onglet-choix="envoyes"]:visible').first().click({ timeout: 20000 }).catch(() => {});
      await o.pg.waitForSelector('[data-vn-route]', { timeout: 20000 }).catch(() => {});
      const route = await o.pg.evaluate(() => [...document.querySelectorAll('[data-vn-route]')].flatMap((e) => (e.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean)));
      const fautifs = route.filter((t) => /^En route · /.test(t));
      dire(route.length > 0 && !fautifs.length, `${v} · B2 Ventes · rangées en route sans « En route · » répété (${route.length} textes${fautifs.length ? ', dont « ' + fautifs[0] + ' »' : route.length ? ', ex. « ' + route[0] + ' »' : ''})`);
      await o.pg.locator('[data-vn-route]').first().scrollIntoViewIfNeeded().catch(() => {}); await cap(o, theme, 'ventes-route');
      await o.pg.locator('[data-colis-onglet-choix="envoyer"]').first().click({ timeout: 8000 }).catch(() => {}); await o.pg.waitForSelector('[data-vn-rang]', { timeout: 15000 }).catch(() => {});
      // B11 — la feuille « ⋯ » d'une vente : le corps v4 (listes groupées à la gouttière), « Relier un achat » est une rangée de 44 et plus
      await o.pg.evaluate(() => window.scrollTo(0, 0));
      await o.pg.locator('[data-vn-rang]').first().click({ timeout: 8000 }).catch(() => {});
      await o.pg.waitForSelector('[data-vn-v4-plus-fiche]', { timeout: 15000 }).catch(() => {});
      await o.pg.locator('[data-vn-v4-plus-fiche]').first().click({ timeout: 8000 }).catch(() => {});
      await o.pg.waitForSelector('[data-vn-v4-plus-feuille]', { timeout: 15000 }).catch(() => {});
      await att(o.pg, 1200);
      const pl = await o.pg.evaluate(() => { const f = document.querySelector('[data-vn-v4-plus-feuille]'); if (!f) return null; const c = f.querySelector('[data-vn-v4-plus-corps]');
        const l = c ? [...c.querySelectorAll(':scope > .n-v3-liste')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }) : [];
        const rel = f.querySelector('[data-vl-relier-achat]'); const cible = rel ? (rel.closest('button') || rel) : null; const po = f.closest('.n-feuille') ? f.closest('.n-feuille').querySelector('.n-feuille-poignee') : f.querySelector('.n-feuille-poignee');
        return { corps: !!c, listes: l, relier: cible ? Math.round(cible.getBoundingClientRect().height) : null, poignee: po ? Math.round(po.getBoundingClientRect().height) : null }; });
      dire(!!pl && pl.corps && pl.listes.length > 0 && pl.listes.every(([g, d]) => g === 22 && d === 368) && (pl.relier == null || pl.relier >= 44) && (pl.poignee == null || pl.poignee >= 44),
        `${v} · B11 Ventes · feuille « ⋯ » d'une vente en v4 (${JSON.stringify(pl)})`);
      await cap(o, theme, 'vente-plus');
      await o.pg.keyboard.press('Escape').catch(() => {}); await att(o.pg, 500); await o.pg.keyboard.press('Escape').catch(() => {});
      // B10 — « Toutes · N » : les mêmes rangées v4 que les autres cases (vignette, « Modèle · taille », prix à droite), à la gouttière
      // (16 depuis la refonte du téléphone du 26 déc., src/natif/refonte-tel.css : tout le contenu d'Annonces et de Ventes ; 22 avant)
      await aller(o, 'ventes');
      await o.pg.locator('[data-vq-toutes]').first().click({ timeout: 8000 }).catch(() => {});
      await o.pg.waitForFunction(() => { const r = document.querySelector('[data-vt-rang]'); return r && r.getBoundingClientRect().height > 0; }, null, { timeout: 20000 }).catch(() => {});   // peinte, pas seulement montée (machine chargée)
      await att(o.pg, 800);
      const vt = await o.pg.evaluate(() => { const rs = [...document.querySelectorAll('[data-vt-rang]')]; const l = rs[0] ? rs[0].closest('.n-v3-liste') : null; const r = l ? l.getBoundingClientRect() : null;
        const h = rs[0] ? Math.round(rs[0].getBoundingClientRect().height) : 0; const ancien = !!document.querySelector('.vrm-ventes-toutes .n-vl-tel, .vrm-ventes-toutes [data-vl-rang]');
        const f = document.querySelector('.vt-v4-tel .n-tt-bouton'); return { n: rs.length, liste: r ? [Math.round(r.left), Math.round(r.right)] : null, h, ancien, filtre: f ? Math.round(f.getBoundingClientRect().left) : null }; });
      dire(vt.n > 0 && vt.liste && vt.liste[0] === 16 && vt.liste[1] === 374 && vt.h >= 44 && !vt.ancien && (vt.filtre == null || vt.filtre === 16), `${v} · B10 Ventes · « Toutes » en rangées v4 (${JSON.stringify(vt)})`);
      await cap(o, theme, 'ventes-toutes');
      // B1
      await aller(o, 'messages');
      // (21 déc., emails-signaler) La rangée est devenue « façon Kops » le 18 déc. (`.vrm-kr-nom`, src/ecrans/FilsTous.jsx) : les
      // anciens sélecteurs (`.vg-fil-1 > b`) ne trouvaient plus rien (0 fil ⇒ rouge sans rien juger). Même règle : le pseudo
      // entier — ni débordement caché (scrollWidth), ni points de suspension, ni coupé par sa rangée (sa boîte DANS le milieu).
      await o.pg.waitForSelector('.vg-ms-liste .vg-fil .vrm-kr-nom', { timeout: 20000 }).catch(() => {});
      await att(o.pg, 600);
      const noms = await o.pg.evaluate(() => [...document.querySelectorAll('.vg-ms-liste .vg-fil .vrm-kr-nom')].map((b) => {
        const cs = getComputedStyle(b); const r = b.getBoundingClientRect(); const m = b.closest('.vrm-kr-mid'); const rm = m ? m.getBoundingClientRect() : r;
        return { t: b.textContent, coupe: b.scrollWidth > b.clientWidth + 1 || (cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible' && b.scrollWidth > b.clientWidth) || r.right > rm.right + 1 || r.width < 1 };
      }));
      dire(noms.length > 0 && !noms.some((n) => n.coupe), `${v} · B1 Messages · pseudo seul entier (${noms.length} fils, ${noms.filter((n) => n.coupe).length} coupés)`);
      await cap(o, theme, 'messages');
      // B4 — Aujourd'hui publie « À régler », puis Argent
      await aller(o, 'journee'); await att(o.pg, 1500);
      await aller(o, 'compta');
      await o.pg.waitForSelector('[data-arg-v4-barre]', { timeout: 20000 }).catch(() => {});
      await att(o.pg, 2500);
      const arg = await o.pg.evaluate(() => { const r = document.querySelector('[data-v2-regler]'); const b = document.querySelector('[data-arg-v4-barre]');
        return { regler: !!(r && !r.closest('.n-feuille')), barreY: b ? Math.round(b.getBoundingClientRect().y) : null }; });
      dire(!arg.regler, `${v} · B4 Argent · « À régler » pas au-dessus de l'écran (barre Mois · Année à y=${arg.barreY})`);
      await cap(o, theme, 'argent');
      await o.pg.locator('[data-v4-rond="menu"]').first().click({ timeout: 5000 }).catch(() => {});
      await att(o.pg, 1200);
      // « À régler » est publié par Aujourd'hui (parfois des secondes après) : la feuille le prend dès qu'il arrive.
      await o.pg.waitForSelector('.n-feuille [data-v2-regler]', { timeout: 20000 }).catch(() => {});
      await cap(o, theme, 'argent-feuille');
      const dansFeuille = await o.pg.evaluate(() => !!document.querySelector('[data-arg-v4-feuille] [data-v2-regler], .n-feuille [data-v2-regler]'));
      dire(dansFeuille, `${v} · B4 Argent · « À régler » dans la feuille « ⋯ »`);
      // B3 — les lectures de la base TENUES : le squelette d'Achats, puis la liste
      // Chaque réponse de la base tenue 6 s (`BANC_LENT`, relu à chaque requête par design-passe) : on regarde l'attente.
      process.env.BANC_LENT = '6000';
      await o.pg.goto(`${URL()}/?tab=achats`, { waitUntil: 'domcontentloaded' });
      // (1er janv.) L'attente d'Achats est celle de ses cartes (`AttenteCartes`, 26 déc.) et la gouttière du téléphone 16 : la RÈGLE (l'attente
      // à la gouttière où la liste arrive) se juge contre la bande « Dépensé », le 1er bloc vrai de l'écran, jamais contre un nombre figé.
      await o.pg.waitForSelector('[data-av-attente] .apt-attente-point', { timeout: 20000 }).catch(() => {});
      const bordsVrais = await o.pg.evaluate(() => { const e = document.querySelector('.av3-tel > .dpb'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
      const sq = await o.pg.evaluate(() => { const e = document.querySelector('[data-av-attente] .apt-attente-point'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
      await cap(o, theme, 'achats-attente');
      delete process.env.BANC_LENT;
      dire(!!sq && !!bordsVrais && sq[0] === bordsVrais[0] && sq[1] === bordsVrais[1], `${v} · B3 Achats · squelette à la gouttière de l'écran (${sq ? sq.join('..') : 'pas vu'} pour ${bordsVrais ? bordsVrais.join('..') : 'pas vu'})`);
      // B6 — la fiche d'un achat finalisé
      await aller(o, 'achats');
      // (30 déc.) « Finalisés » est devenu l'onglet « Vente finalisée » : par sa clé.
      await o.pg.locator('[data-av3-tuile="termines"]').first().click({ timeout: 8000 }).catch(() => {});
      await att(o.pg, 1200);
      const rangA = o.pg.locator('.av3-tel .ra-zone, [data-av-rangee], .av3 .n-v3-liste button, .av3 .n-liste-groupee button').first();
      const prixListe = ([...(await rangA.innerText({ timeout: 8000 }).catch(() => '')).matchAll(/(?<![\d,])\d{1,3}(?:[\u202f\u00a0 ]\d{3})*,\d\d[\u202f\u00a0 ]?€/g)].pop() || [''])[0].replace(/[\s\u202f\u00a0]/g, '');
      await rangA.click({ timeout: 8000 }).catch(() => {});
      // (24 déc.) Un achat pas encore relié s'ouvre sur « Relier achats et ventes », l'achat choisi en tête ; relié, sur sa fiche. Les deux sont jugés.
      await o.pg.waitForSelector('.n-poussee.n-fiche, [data-rg-choisi], .vrm-rg-sous', { timeout: 15000 }).catch(() => {});
      await att(o.pg, 2500);
      const relier = await o.pg.evaluate(() => { const c = document.querySelector('.vrm-rg-sous'); let p = c; for (let i = 0; i < 4 && p && !/€/.test(p.innerText); i++) p = p.parentElement; return p ? p.innerText.replace(/[\s\u202f]/g, '') : null; });
      const fiche = relier ? { vide: false, vu: false, relier: true } : await o.pg.evaluate(() => { const f = document.querySelector('.n-poussee.n-fiche'); if (!f) return null; const h = f.querySelector('.n-herite[data-fiche-actions]');
        if (!h) return { vide: false, vu: false }; const r = h.getBoundingClientRect(); const ligne = h.querySelector('[data-fiche-actions-ligne]'); return { vide: !!ligne && !ligne.childElementCount, vu: r.height > 0 }; });
      dire(!!fiche && !(fiche.vide && fiche.vu), `${v} · B6 Fiche d'un achat · aucun bloc « Actions » vide à l'écran (${fiche ? JSON.stringify(fiche) : 'fiche pas ouverte'})`);
      // B8 — la fiche d'un achat « Sans N° » dit le prix que la liste écrit (même source), jamais « — » à côté de 28,00 €.
      const cases = relier || await o.pg.evaluate(() => { const c = document.querySelector('.n-poussee.n-fiche [data-fd-v4-cases]'); return c ? c.innerText.replace(/[\s\u202f]/g, '') : null; });
      dire(!!prixListe && !!cases && cases.includes(prixListe), `${v} · B8 Fiche d'un achat · le prix de la liste (${prixListe || 'pas lu'}) est dans ses cases (${cases || 'pas vues'})`);
      await cap(o, theme, 'fiche-achat');
      // B5 — une feuille : Préparer mes photos.
      // (17 déc., bancs réparés) « Photos » du Menu et du « + » ouvrent désormais le studio photo (src/atelier/Studio.jsx, son viseur) ;
      // la feuille « Nouvel article » (src/enAttente/EnAttente.jsx `Creer`, son plein `data-ea-reserver`) s'ouvre par « + » → « Mes N° en
      // attente » → « Nouvel article » (`data-ea-nouveau`). Le « + » de la barre envoie `vrm:nouveau` (src/enAttente/preparer.js) : le banc
      // envoie le même évènement, puis touche les deux entrées.
      await aller(o, 'menu');
      await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm:nouveau'))).catch(() => {});
      // (21 déc.) « Mes N° en attente » se tait quand il n'y en a AUCUN (12 déc., src/enAttente/Nouveau.jsx) : la base du banc
      // n'en a pas, l'entrée n'existe donc pas. La feuille s'ouvre alors par l'évènement qu'envoient ses entrées (le rond « + »
      // d'Annonces, « Publier » : `ouvrirPreparerPhotos`, src/enAttente/preparer.js) — la RÈGLE jugée (la couleur du plein) est la même.
      const parAttente = await o.pg.locator('[data-nv-action="en-attente"]:visible').count().catch(() => 0);
      if (parAttente) {
        await o.pg.locator('[data-nv-action="en-attente"]:visible').first().click({ timeout: 8000 }).catch(() => {});
        await o.pg.locator('[data-ea-nouveau]:visible').first().click({ timeout: 10000 }).catch(() => {});
      } else {
        await o.pg.keyboard.press('Escape').catch(() => {}); await att(o.pg, 400);
        await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:preparer-photos', { detail: { appareil: false, fichiers: null } }))).catch(() => {});
      }
      await o.pg.waitForSelector('.n-feuille [data-ea-reserver], .n-feuille [data-na-continuer]', { timeout: 15000 }).catch(() => {});
      await att(o.pg, 800);
      // (1er janv.) Sans photo, l'étape 1 a un bouton TEINTÉ (« Continuer sans photo », 31 déc.) : le bouton PLEIN est à l'étape suivante. Sa couleur est
      // l'accent teal (30 déc., sa planche ; CLAUDE.md §3 « Palette »), jamais l'ardoise ni une autre teinte.
      if (await o.pg.locator('.n-feuille [data-na-sans-photo]:visible').count().catch(() => 0)) { await o.pg.locator('.n-feuille [data-na-sans-photo]:visible').first().click({ timeout: 8000 }).catch(() => {}); await att(o.pg, 900); }
      const plein = await o.pg.evaluate(() => { const b = document.querySelector('.n-feuille .n-bouton[data-n-variante="plein"]:is([data-ea-reserver], [data-na-continuer]), .n-feuille :is([data-ea-reserver], [data-na-continuer]) .n-bouton[data-n-variante="plein"]'); return b ? getComputedStyle(b).backgroundColor : null; });
      const attendu = sombre ? 'rgb(124, 201, 206)' : 'rgb(13, 106, 107)';
      dire(plein === attendu, `${v} · B5 Feuille · bouton plein ${plein || 'pas vu'} (attendu ${attendu})`);
      await cap(o, theme, 'feuille-photos');
      // B13 — Menu → Photos, À distance, Extension : aucun bloc VISIBLE de plus de 12 mots (le détail est derrière « Pourquoi ? »)
      const longs = () => o.pg.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const vus = new Set(); let n;
        while ((n = w.nextNode())) { const e = n.parentElement; if (!e || vus.has(e) || e.closest('style,script,[hidden],[aria-hidden="true"]')) continue; vus.add(e); const r = e.getBoundingClientRect(); if (!r.height || !r.width) continue;
          const mots = (e.innerText || '').trim().split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length; if (mots > 12 && e.childElementCount < 3) out.push(mots + ' : ' + e.innerText.trim().slice(0, 50)); } return out; });
      const lg = { photos: await longs() };
      for (const [nom, lib] of [['distance', 'À distance'], ['extension', 'Extension']]) {
        await aller(o, 'menu'); await o.pg.getByText(lib, { exact: true }).first().click({ timeout: 8000 }).catch(() => {}); await att(o.pg, 2500);
        await o.pg.evaluate(() => window.scrollTo(0, 1e6)); await att(o.pg, 400); lg[nom] = await longs();
      }
      dire(Object.values(lg).every((l) => !l.length), `${v} · B13 Menu · Photos, À distance, Extension : aucun texte visible de plus de 12 mots (${JSON.stringify(lg).slice(0, 300)})`);
      // B14 — Menu : le « ? » de « Une question ? » ne passe pas seul à la ligne ; son champ fait 44 px
      await aller(o, 'menu'); await att(o.pg, 800);
      const q = await o.pg.evaluate(() => { const t = [...document.querySelectorAll('.n-tuile-menu-libelle')].find((e) => /question/i.test(e.textContent)); if (!t || !t.firstChild) return null;
        const tx = t.firstChild; const L = tx.textContent.length; const r = (i) => { const g = document.createRange(); g.setStart(tx, i); g.setEnd(tx, i + 1); return Math.round(g.getBoundingClientRect().top); };
        return { seul: r(L - 1) !== r(L - 3) }; });
      await o.pg.locator('[data-question-ouvrir]').first().click({ timeout: 8000 }).catch(() => {});
      await o.pg.waitForSelector('[data-question-champ]', { timeout: 10000 }).catch(() => {}); await att(o.pg, 600);
      const hq = await o.pg.evaluate(() => { const c = document.querySelector('[data-question-champ]'); return c ? Math.round(c.getBoundingClientRect().height) : 0; });
      dire(!!q && !q.seul && hq >= 44, `${v} · B14 Menu · « Une question ? » sur sa ligne (${JSON.stringify(q)}), champ ${hq} px`);
      await cap(o, theme, 'une-question');
      // B15 — les prix : deux décimales partout (« 53,00 € »), Ventes · À envoyer comme « Toutes »
      await aller(o, 'ventes');
      await o.pg.waitForSelector('[data-vn-rang]', { timeout: 15000 }).catch(() => {}); await att(o.pg, 800);
      const pv = await o.pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang] .n-v3-ligne-valeur')].map((e) => e.textContent.trim()).filter((t) => /€/.test(t)).slice(0, 8));
      dire(pv.length > 0 && pv.every((t) => /\d,\d\d[   ]€$/.test(t)), `${v} · B15 Ventes · prix à deux décimales (${pv.slice(0, 4).join(' | ') || 'pas vus'})`);
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
    // B9 — un nouveau vendeur SANS AUCUN compte relié (base vide, les quatre sites lus) : Ma journée et Argent ne restent jamais
    // en attente — l'état vide v4 (titre, une ligne, « Relier un compte »), plus de paragraphe de l'ancien design.
    if (!process.env.SANS_VIDE) {
      const at = '2026-11-01T10:00:00.000Z';
      const b = { accounts: [], rows: [], main: [{ id: 'main', data: { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' } } }] };
      const o = await P.ouvrir(nav, { W: 390, sombre: true, b, url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      for (const [tab, nom] of [['journee', 'Ma journée'], ['compta', 'Argent']]) {
        await aller(o, tab);
        await o.pg.waitForSelector('[data-v4-vide="sans-compte"]', { timeout: 20000 }).catch(() => {});
        await att(o.pg, 1500);
        const e = await o.pg.evaluate(() => { const ti = document.querySelector('.n-v3-titre'), v = document.querySelector('[data-v4-vide="sans-compte"]'); const r = v ? v.getBoundingClientRect() : null;
          const geste = v ? v.querySelector('[data-v4-vide-geste]') : null; const ligne = v ? v.querySelector('.n-v4-vide-ligne') : null;
          return { vu: !!(r && r.height > 0), geste: geste ? geste.innerText.trim() : '', mots: ligne ? ligne.innerText.trim().split(/\s+/).length : 0, gauche: r ? Math.round(r.left) : null, titre: ti ? Math.round(ti.getBoundingClientRect().left) : -1,   // (1er janv.) la gouttière de CET écran : celle de son titre
            attente: !!document.querySelector('.vrm-main [data-v2-chiffres], .vrm-main [data-arg-v4-barre]'), paragraphe: !!document.querySelector('[data-compta-pas-calcule]') }; });
        // (et rien de l'ancien design sous lui : les replis « Gains et versements… » d'Argent, vides, restent cachés)
        e.replis = await o.pg.evaluate(() => { const d = document.querySelector('[data-compta-q="detail"]'); return !!(d && d.getBoundingClientRect().height > 0); });
        dire(e.vu && e.geste === 'Relier un compte' && e.mots > 0 && e.mots <= 8 && e.gauche === e.titre && !e.attente && !e.paragraphe && !e.replis, `390 sombre · B9 ${nom} sans compte · état vide v4 (${JSON.stringify(e)})`);
        await cap(o, 'sombre', tab + '-sans-compte');
      }
      // B12 — Stock sans aucune étagère : l'état vide v4 et UN bouton « Créer un meuble » (18 déc., chasse-defauts-suite : le mot de l'ordinateur et de « Mes meubles »)
      await aller(o, 'garage');
      // (30 déc.) Sans AUCUN compte, Stock montre « Relie ton premier compte » (les cinq écrans vides se ressemblent) et garde « Créer un meuble » dessous.
      await o.pg.waitForSelector('[data-v4st-vue="neuf"] [data-v4-vide="sans-compte"]', { timeout: 15000 }).catch(() => {});
      await att(o.pg, 800);
      const st = await o.pg.evaluate(() => { const v = document.querySelector('[data-v4st-vue="neuf"] [data-v4-vide="sans-compte"]'), ti = [...document.querySelectorAll('.n-v3-titre, .vrm-barre-haut h1, .n-barre-titre h1, h1')].find((e) => e.getBoundingClientRect().width > 0 && /^Stock/.test(e.textContent)); const r = v ? v.getBoundingClientRect() : null; const g = document.querySelector('[data-v4st-vue="neuf"] [data-creer-meuble]');
        return { vu: !!(r && r.height > 0), geste: g ? g.innerText.trim() : '', h: g ? Math.round(g.getBoundingClientRect().height) : 0, gauche: r ? Math.round(r.left) : null, titre: ti ? Math.round(ti.getBoundingClientRect().left) : -1 }; });
      dire(st.vu && st.geste === 'Créer un meuble' && st.h >= 44 && st.gauche === st.titre, `390 sombre · B12 Stock sans étagère · état vide v4 (${JSON.stringify(st)})`);
      await cap(o, 'sombre', 'stock-vide');
      if (o.erreurs.length) dire(false, `390 sombre vide · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
    // B7 — la base de 1 000 articles (3 comptes, 180 ventes) : chaque vente dans UNE case, la somme des quatre = « Toutes »
    // (avant : 48 + 912 + 30 + 0 = 990 contre 1 002 — les ventes en route de plus de 45 jours n'étaient dans aucune case).
    // Puis Achats : la même somme.
    if (!process.env.SANS_VOLUME) {
      const b = fabriquerVolume({ comptes: 3, ventes: 1000, annonces: 1000 }); const m = b.main[0].data; const at = '2026-11-01T10:00:00.000Z';
      Object.assign(m, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin', 'ebay'], at }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' } });
      const o = await P.ouvrir(nav, { W: 390, sombre: true, b, url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      await aller(o, 'ventes');
      await o.pg.waitForFunction(() => { const t = document.querySelector('[data-vq-toutes]'); const c = [...document.querySelectorAll('[data-vq-case]')];
        return t && t.getAttribute('data-colis-onglet-n') && c.length >= 4 && c.every((e) => e.getAttribute('data-colis-onglet-n') !== ''); }, null, { timeout: 30000 }).catch(() => {});
      await att(o.pg, 2000);
      const s = await o.pg.evaluate(() => { const t = document.querySelector('[data-vq-toutes]'); const c = {}; for (const e of document.querySelectorAll('[data-vq-case]')) c[e.getAttribute('data-vq-case')] = e.getAttribute('data-colis-onglet-n');
        return { toutes: t ? t.getAttribute('data-colis-onglet-n') : null, c }; });
      const somme = Object.values(s.c).reduce((x, n) => x + (n === '' || n == null ? NaN : Number(n)), 0);
      dire(s.toutes != null && s.toutes !== '' && Object.keys(s.c).length >= 4 && somme === Number(s.toutes), `390 sombre · B7 Ventes (1 000) · chaque vente dans une case : ${Object.entries(s.c).map(([k, n]) => k + ' ' + n).join(' + ')} = ${somme} (Toutes ${s.toutes})`);
      await cap(o, 'sombre', 'ventes-volume');
      await aller(o, 'achats');
      await o.pg.waitForFunction(() => { const e = document.querySelector('[data-av-total]'); return e && e.getAttribute('data-av-total') !== ''; }, null, { timeout: 30000 }).catch(() => {});
      await att(o.pg, 1500);
      const a = await o.pg.evaluate(() => { const e = document.querySelector('[data-av-total]'); if (!e) return null; const g = (k) => e.getAttribute('data-av-' + k);
        return { cours: g('cours'), finalises: g('finalises'), annules: g('annules'), retours: g('retours'), total: g('total') }; });
      const sa = a ? ['cours', 'finalises', 'annules', 'retours'].reduce((x, k) => x + (a[k] === '' ? NaN : Number(a[k])), 0) : NaN;
      dire(!!a && a.total !== '' && sa === Number(a.total), `390 sombre · B7 Achats (1 000) · somme des cases ${sa} = total ${a ? a.total : 'pas vu'} (${a ? JSON.stringify(a) : ''})`);
      if (o.erreurs.length) dire(false, `390 sombre volume · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
