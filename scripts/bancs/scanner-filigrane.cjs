process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « SCANNER UNE PHOTO » (20 déc. 2026, lot scanner-filigrane)
//  Julien (20 déc.) : « un endroit où on peut scanner une photo et VRM te dit s'il y a un filigrane avec un numéro ».
//  Réglage « comme Julien » (_comme-julien.cjs : sombre, SA barre avec « Plus », données INVENTÉES), le vrai `dist/`, 390 tactile
//  (iPhone) et 1512. Les photos sont fabriquées ICI par le navigateur (aplats et formes, aucune vraie photo) et marquées par les
//  VRAIES fonctions de pose (src/enAttente/filigraneCle.js `poserMarqueCle`, src/enAttente/filigrane.js `poserFiligrane`),
//  puis encodées en JPEG qualité 0,8 — ce que l'app reçoit d'une galerie. La clé et les dossiers sont inventés.
//
//    E  l'entrée est RENDUE et visible : la tuile « Scanner photo » du Menu « Plus » (390) / de la colonne « Outils » (1512),
//       un toucher ouvre la feuille ;
//    T  photo marquée (marque à clé, JPEG q 0,8) ⇒ « Filigrane trouvé · N° 152 », l'article (sa vignette, son titre), et le
//       toucher de la rangée ouvre SA fiche (l'atelier sur ce dossier) ;
//    A  photo marquée par l'ANCIENNE marque (le N°) ⇒ le même article, N° 152 ; « Pourquoi ? » dit laquelle ;
//    R  photo sans marque ⇒ « Aucun filigrane lu », jamais un N° ;
//    C  deux photos aux identifiants différents ⇒ « Pas su » (contradiction), aucun article ;
//    I  identifiant lu, juste, qu'aucun dossier ne porte ⇒ « Filigrane lu, article introuvable » + le code ;
//    F  la lecture tient l'écran vivant (un état « lecture » montré, la page répond pendant) ; aucune erreur de page.
//  (21 déc., scanner-introuvable — Julien, iPhone : « Filigrane lu, article introuvable · Code k604622 ») :
//    K  identifiant porté SEULEMENT par « Republier à la main » (`vrm_repub_main`, aucune fiche) ⇒ trouvé, N° 87, son compte ;
//    S  fiche marquée SANS N° ⇒ trouvé, « Pas encore de N° » ;
//    X  fiche RETIRÉE ⇒ trouvé, « Dossier retiré le … » + « Remettre » (un toucher remet le dossier) ;
//    I  (réécrit) personne ⇒ « Aucun de tes articles ne porte ce filigrane » + « Articles lus … », le code sous « Pourquoi ? » ;
//    L  la lecture SE VOIT : la photo balayée, « Lecture du filigrane… », « Photo 2 sur 3 » (captures `*-lecture`).
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>` (captures).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const os = require('os');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
const pw = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0, ok = 0;
const dire = (c, l, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${l}${!c && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 500) : ''}`); };
const cap = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };

// Données INVENTÉES : une clé de marque (64 hex), deux dossiers du studio dont le 152 marqué.
const CLE = '5c'.repeat(16) + 'a3'.repeat(16);
const ID_152 = 601572, ID_AUTRE = 333444, ID_INCONNU = 777001, ID_REPUB = 604622, ID_SANSN = 444555, ID_RET = 555666;
const FICHES = {
  'fiche-152': { id: 'fiche-152', numero: '152', titre: 'Basket montante grise (exemple)', origine: 'en-attente', marquees: true, marqueId: ID_152, creeAt: '2026-12-18T10:00:00.000Z' },
  'fiche-160': { id: 'fiche-160', numero: '160', titre: 'Basket basse blanche (exemple)', origine: 'en-attente', marquees: true, marqueId: ID_AUTRE, creeAt: '2026-12-19T10:00:00.000Z' },
  // (21 déc.) Un article préparé SANS N°, un dossier RETIRÉ (marque posée, `marquees` jamais écrit).
  'fiche-sansn': { id: 'fiche-sansn', numero: '', titre: 'Mocassin cuir marron (exemple)', origine: 'atelier', marquees: true, marqueId: ID_SANSN, creeAt: '2026-12-20T10:00:00.000Z' },
  'fiche-ret': { id: 'fiche-ret', numero: '140', titre: 'Botte noire (exemple)', origine: 'en-attente', marqueId: ID_RET, retireeAt: '2026-12-18T09:00:00.000Z', creeAt: '2026-12-10T10:00:00.000Z' },
};
// (21 déc.) « Republier à la main » : la marque vit dans le suivi, aucune fiche (le cas réel de Julien).
const REPUB = { '7000000001': { uid: '3150000000', dest: '3150000011', num: '87', titre: 'Derby cuir noir (exemple)', domain: 'www.vinted.fr', marqueId: ID_REPUB, marquees: true, marqueesAt: '2026-12-20T17:40:00.000Z', at: '2026-12-20T17:38:00.000Z' } };

// Le module de pose, bâti depuis les sources de CET arbre (les VRAIES fonctions), exposé dans une page vierge.
async function modulePose() {
  const r = await esbuild.build({ stdin: { contents: `import { poserMarqueCle } from ${JSON.stringify(path.join(RACINE, 'src/enAttente/filigraneCle.js'))};
import { poserFiligrane } from ${JSON.stringify(path.join(RACINE, 'src/enAttente/filigrane.js'))};
window.__pose = { poserMarqueCle, poserFiligrane };`, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'iife', logLevel: 'error' });
  return r.outputFiles[0].text;
}
// Une photo inventée 1200 × 900 (des formes sur un fond béton), marquée ou non, en JPEG q 0,8 ; rend du base64.
function fabriquer({ graine, cle = null, id = null, numero = null }) {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900; const g = cv.getContext('2d');
  g.fillStyle = '#8f8f93'; g.fillRect(0, 0, 1200, 900);
  for (let i = 0; i < 170; i++) { g.fillStyle = `hsl(${(i * 37 + graine * 50) % 360},${20 + (i % 30)}%,${28 + (i * 7) % 50}%)`; g.beginPath(); g.ellipse((i * 97 + graine * 31) % 1200, (i * 53 + graine * 17) % 900, 30 + (i % 50), 20 + (i % 30), i, 0, 6.3); g.fill(); }
  const im = g.getImageData(0, 0, 1200, 900);
  if (cle && id) window.__pose.poserMarqueCle(im.data, 1200, 900, { cle, id });
  if (numero) window.__pose.poserFiligrane(im.data, 1200, 900, numero);
  g.putImageData(im, 0, 0);
  return new Promise((ok) => cv.toBlob((b) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(b); }, 'image/jpeg', 0.8));
}

async function photos(nav) {
  const ctx = await nav.newContext(); const pg = await ctx.newPage();
  await pg.setContent('<!doctype html><title>pose</title>');
  await pg.addScriptTag({ content: await modulePose() });
  const f = async (o) => Buffer.from(await pg.evaluate(fabriquer, o), 'base64');
  const out = {
    marquee: await f({ graine: 1, cle: CLE, id: ID_152 }),
    marquee2: await f({ graine: 2, cle: CLE, id: ID_152 }),
    autre: await f({ graine: 3, cle: CLE, id: ID_AUTRE }),
    inconnue: await f({ graine: 4, cle: CLE, id: ID_INCONNU }),
    repub: await f({ graine: 7, cle: CLE, id: ID_REPUB }),
    sansn: await f({ graine: 8, cle: CLE, id: ID_SANSN }),
    ret: await f({ graine: 9, cle: CLE, id: ID_RET }),
    ancienne: await f({ graine: 5, numero: '152' }),
    vierge: await f({ graine: 6 }),
  };
  await ctx.close();
  return out;
}

const fichier = (nom, buffer) => ({ name: nom + '.jpg', mimeType: 'image/jpeg', buffer });
async function scanner(pg, liste, { capLecture = '' } = {}) {
  // (1er janv.) La page répond-elle ? Le FIL PRINCIPAL est suivi pendant TOUTE la lecture (« longtask » : ce qui le bloque). Avant : une seule
  // image attendue, à un seul instant — 7 ms seul, 989 ms une fois en CI, trois bancs à la fois, sans que rien ne bloque la page (la lecture est
  // dans un Worker) ; et un blocage juste avant ou après cet instant passait.
  await pg.evaluate(() => { const g = window.__gel = { max: 0, suivi: false }; try { g.o = new PerformanceObserver((l) => { for (const x of l.getEntries()) g.max = Math.max(g.max, Math.round(x.duration)); }); g.o.observe({ type: 'longtask' }); g.suivi = PerformanceObserver.supportedEntryTypes.includes('longtask'); } catch (_) {} });
  await pg.setInputFiles('[data-fgs-fichier]', liste);
  // F — un état « lecture » montré (la page répond pendant : on le lit pendant la lecture).
  const vuLecture = await pg.waitForSelector('[data-fgs][data-fgs-phase="lecture"]', { timeout: 4000 }).then(() => true, () => false);
  let lecture = null;
  if (capLecture) {
    // L — la photo balayée, l'étape, « Photo 2 sur 3 » (photo 2 attendue quand il y en a plusieurs).
    if (liste.length > 1) await pg.waitForSelector('[data-fgs-lecture^="2/"]', { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(150);
    lecture = await pg.evaluate(async () => { const l = document.querySelector('[data-fgs-lecture]'); if (!l) return null; const img = l.querySelector('.fgs-cadre img'); const b = l.querySelector('.fgs-balai');
      // La ligne BOUGE : sa position relue à 250 ms d'écart diffère (une animation figée passerait l'œil du DOM).
      const t1 = b ? getComputedStyle(b).transform : ''; await new Promise((r) => setTimeout(r, 250)); const t2 = b ? getComputedStyle(b).transform : '';
      return { bouge: !!t1 && t1 !== t2, etape: l.getAttribute('data-fgs-etape'), texte: l.innerText.replace(/\s+/g, ' '), photo: !!(img && img.naturalWidth > 0), balai: !!b && getComputedStyle(b).animationName === 'fgs-balai', compte: (l.querySelector('[data-fgs-compte]') || {}).textContent || '' }; });
    await cap(pg, capLecture);
  }
  await pg.waitForSelector('[data-fgs][data-fgs-phase="fini"]', { timeout: 90000 });
  await pg.waitForTimeout(350);
  const vivant = await pg.evaluate(() => { const g = window.__gel; if (!g || !g.suivi) return null; for (const x of g.o.takeRecords()) g.max = Math.max(g.max, Math.round(x.duration)); g.o.disconnect(); return g.max; });   // null : pas suivi ⇒ rouge, jamais « 0 »
  const e = await pg.evaluate(() => {
    const f = document.querySelector('[data-fgs]');
    const t = f && f.querySelector('[data-fgs-trouve]');
    const ligne = f && f.querySelector('[data-fgs-ouvrir]');
    const img = ligne && ligne.querySelector('img');
    const pq = f && f.querySelector('[data-fgs-pourquoi] .n-pourquoi-texte');
    return { etat: f && f.getAttribute('data-fgs-etat'), trouve: t ? t.getAttribute('data-fgs-trouve') : null, fiche: t ? t.getAttribute('data-fgs-fiche') : null,
      texte: f ? f.innerText.replace(/\s+/g, ' ').slice(0, 400) : '', ligne: ligne ? ligne.innerText.replace(/\s+/g, ' ') : '', vignette: !!(img && img.naturalWidth > 0),
      introuvable: (f && f.querySelector('[data-fgs-introuvable]') || { getAttribute: () => null }).getAttribute('data-fgs-introuvable'),
      passu: (f && f.querySelector('[data-fgs-passu]') || { getAttribute: () => null }).getAttribute('data-fgs-passu'),
      rien: !!(f && f.querySelector('[data-fgs-rien]')), par: (f && f.querySelector('[data-fgs-pourquoi]') || { getAttribute: () => null }).getAttribute('data-fgs-pourquoi'),
      pourquoi: pq ? pq.textContent : '', source: t ? t.getAttribute('data-fgs-source') : null, sansN: !!(t && t.getAttribute('data-fgs-sans-numero')),
      retiree: !!(t && t.getAttribute('data-fgs-retiree')), remettre: !!(f && f.querySelector('[data-fgs-remettre]')),
      compte: ligne ? ligne.getAttribute('data-fgs-compte') : null, vu: (f && f.querySelector('[data-fgs-vu]') || { getAttribute: () => null }).getAttribute('data-fgs-vu') };
  });
  return { ...e, vuLecture, vivant, lecture };
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    const PH = await photos(nav);
    for (const W of LARGEURS) {
      const tel = W < 600, v = `${W} sombre`;
      const b = J.base();
      b.main[0].data.vrm_cle_marque = { v: 1, cle: CLE, at: '2026-12-01T09:00:00.000Z' };
      b.main[0].data.vrm_fiches_neuves = FICHES;
      b.main[0].data.vrm_repub_main = REPUB;
      const o = await J.ouvrir(P, nav, { W, b });
      const pg = o.pg;
      await pg.goto(`http://localhost:${P.PORT}/?tab=${tel ? 'menu' : 'journee'}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(pg);
      // E — l'entrée, rendue et visible.
      if (tel) { await pg.waitForSelector('[data-menu-choix="scanner"]', { state: 'visible', timeout: 20000 }).catch(() => {}); await pg.tap('[data-menu-choix="scanner"]').catch(() => {}); await pg.waitForTimeout(500); }   // (31 déc.) une tuile « Scanner », deux scanners
      const ent = await pg.waitForSelector('[data-fgs-menu]', { state: 'visible', timeout: 20000 }).then(() => true, () => false);
      const boite = ent ? await pg.evaluate(() => { const r = document.querySelector('[data-fgs-menu]').getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), txt: document.querySelector('[data-fgs-menu]').innerText.trim(), voisines: [...document.querySelectorAll('.n-laterale-groupe:not([data-n-rangee]) > .n-laterale-entree')].filter((x) => x.getClientRects().length).map((x) => Math.round(x.getBoundingClientRect().height)) }; }) : null;
      // (1er janv.) À l'ordinateur, la colonne suit le dessin du panneau de l'extension (31 déc., src/natif/panneau/) : des entrées de 32 px à la SOURIS,
      // toutes de la même hauteur. Au doigt, 44 px restent exigés (CLAUDE.md §7).
      dire(ent && boite && (tel ? boite.h >= 44 : boite.h >= 32 && boite.voisines.length > 3 && boite.voisines.every((h) => h === boite.h)), `${v} · E l'entrée « Scanner photo » est rendue, visible, ${tel ? '≥ 44 px (Menu « Plus » › Outils)' : '≥ 32 px et de la hauteur de ses voisines (colonne › Outils)'}`, boite);
      if (ent) await cap(pg, `${W}-sombre-entree`);
      if (!ent) { await o.ctx.close().catch(() => {}); continue; }
      if (tel) await pg.tap('[data-fgs-menu]'); else await pg.click('[data-fgs-menu]');
      const ouverte = await pg.waitForSelector('[data-fgs][data-fgs-phase="choix"]', { timeout: 15000 }).then(() => true, () => false);
      dire(ouverte, `${v} · E un toucher ouvre la feuille « Scanner une photo »`);
      if (!ouverte) { await o.ctx.close().catch(() => {}); continue; }
      await pg.waitForTimeout(500); await cap(pg, `${W}-sombre-feuille`);

      // L — la lecture se voit (trois photos : « Photo 2 sur 3 »), capturée pendant.
      // (une photo sans marque se lit en 1 à 2 s : la lecture dure assez pour être vue et capturée)
      const l3 = await scanner(pg, [fichier('vierge', PH.vierge), fichier('vierge', PH.vierge), fichier('marquee', PH.marquee)], { capLecture: `${W}-sombre-lecture` });
      dire(l3.lecture && l3.lecture.photo && l3.lecture.balai && l3.lecture.bouge && /Lecture du filigrane|Recherche de l’article/.test(l3.lecture.texte) && /Photo 2 sur 3/.test(l3.lecture.compte),
        `${v} · L la lecture se voit : la photo balayée, l'étape, « Photo 2 sur 3 »`, l3.lecture);
      dire(l3.etat === 'trouve' && l3.trouve === '152', `${v} · L trois photos du même article ⇒ N° 152`, { etat: l3.etat, n: l3.trouve });
      await cap(pg, `${W}-sombre-resultat`);

      // T — marque à clé, JPEG q 0,8.
      const t = await scanner(pg, [fichier('marquee', PH.marquee)]);
      dire(t.etat === 'trouve' && t.trouve === '152' && t.fiche === 'fiche-152' && /N° 152/.test(t.texte) && /Basket montante grise/.test(t.ligne) && t.vignette,
        `${v} · T photo marquée (JPEG q 0,8) ⇒ « Filigrane trouvé · N° 152 », l'article et sa vignette`, t);
      dire(t.par === 'cle' && /marque à clé/.test(t.pourquoi) && !/marque à clé/.test(t.texte.replace(t.pourquoi, '')), `${v} · T « Pourquoi ? » seul dit quelle marque a parlé (à clé)`, { par: t.par, pq: t.pourquoi });
// Jugée aussi sur la lecture LONGUE (deux photos sans marque : ≈ 2 s chacune) ; une photo marquée se lit trop vite pour montrer un gel.
      const gel = l3.vivant == null || t.vivant == null ? null : Math.max(l3.vivant, t.vivant);
      dire(l3.vuLecture && t.vuLecture && gel != null && gel < 500, `${v} · F l'état « lecture » est montré et la page répond pendant (blocage le plus long : ${gel} ms)`, { vu: [l3.vuLecture, t.vuLecture], trois: l3.vivant, une: t.vivant });
      await cap(pg, `${W}-sombre-trouve`);

      // A — l'ancienne marque (le N°).
      const a = await scanner(pg, [fichier('ancienne', PH.ancienne)]);
      dire(a.etat === 'trouve' && a.trouve === '152' && a.par === 'ancien', `${v} · A ancienne marque (le N°) ⇒ le même article, N° 152, « Pourquoi ? » dit « ancienne »`, a);

      // R — sans marque.
      const r = await scanner(pg, [fichier('vierge', PH.vierge)], { capLecture: `${W}-sombre-lecture-1` });
      dire(r.etat === 'rien' && r.rien && !r.trouve && !r.introuvable && !/N° \d/.test(r.texte), `${v} · R photo sans marque ⇒ « Aucun filigrane lu », aucun N°`, r);
      dire(/preuve/i.test(r.texte), `${v} · R « pas une preuve d'absence » est dit`, r.texte);
      await cap(pg, `${W}-sombre-rien`);

      // C — deux identifiants différents.
      const c = await scanner(pg, [fichier('marquee2', PH.marquee2), fichier('autre', PH.autre)]);
      dire(c.etat === 'passu' && c.passu === 'contradiction' && !c.trouve, `${v} · C deux photos, deux identifiants ⇒ « Pas su » (contradiction), aucun article`, c);
      await cap(pg, `${W}-sombre-passu`);

      // K — le cas réel : identifiant porté SEULEMENT par « Republier à la main ».
      const k = await scanner(pg, [fichier('repub', PH.repub)]);
      dire(k.etat === 'trouve' && k.trouve === '87' && k.source === 'repub' && /N° 87/.test(k.texte) && /Derby cuir noir/.test(k.ligne) && /Republié à la main/.test(k.ligne),
        `${v} · K identifiant de « Republier à la main » (aucune fiche) ⇒ « Filigrane trouvé · N° 87 », l'article`, k);
      dire(k.compte === 'boutique_runner' && /boutique_runner/.test(k.ligne), `${v} · K le compte de la republication est dit`, { compte: k.compte, ligne: k.ligne });
      await cap(pg, `${W}-sombre-repub`);
      // S — fiche sans N°.
      const sn = await scanner(pg, [fichier('sansn', PH.sansn)]);
      dire(sn.etat === 'trouve' && sn.sansN && sn.trouve === '' && /Pas encore de N°/.test(sn.texte) && /Mocassin cuir marron/.test(sn.ligne) && !/N° \d/.test(sn.texte),
        `${v} · S fiche sans N° ⇒ trouvé, « Pas encore de N° », aucun N° inventé`, sn);
      await cap(pg, `${W}-sombre-sans-numero`);
      // X — fiche retirée, « Remettre ».
      const x = await scanner(pg, [fichier('ret', PH.ret)]);
      dire(x.etat === 'trouve' && x.trouve === '140' && x.retiree && /Dossier retiré le 18\/12/.test(x.texte) && x.remettre, `${v} · X fiche retirée ⇒ trouvé, N° 140, « Dossier retiré le 18/12 » + « Remettre »`, x);
      await cap(pg, `${W}-sombre-retiree`);
      if (x.remettre) {
        if (tel) await pg.tap('[data-fgs-remettre]'); else await pg.click('[data-fgs-remettre]');
        const remis = await pg.waitForFunction(() => { try { const t = JSON.parse(localStorage.getItem('vrm_fiches_neuves') || '{}'); return t['fiche-ret'] && !t['fiche-ret'].retireeAt && /Dossier remis/.test(document.querySelector('[data-fgs]').innerText); } catch (_) { return false; } }, null, { timeout: 5000 }).then(() => true, () => false);
        dire(remis, `${v} · X « Remettre » remet le dossier (retireeAt effacé) et le dit`);
      }

      // I — identifiant juste, aucun dossier.
      const i = await scanner(pg, [fichier('inconnue', PH.inconnue)]);
      dire(i.etat === 'introuvable' && i.introuvable === 'k' + ID_INCONNU && /Aucun de tes articles ne porte ce filigrane/.test(i.texte) && /Articles lus/.test(i.texte) && Number(i.vu) > 0 && !i.trouve,
        `${v} · I identifiant lu, aucun article ⇒ « Aucun de tes articles ne porte ce filigrane » + « Articles lus … »`, i);
      dire(new RegExp('k' + ID_INCONNU).test(i.pourquoi) && /autre compte VRM/.test(i.pourquoi) && !/introuvable/.test(i.texte), `${v} · I le code et les causes sont sous « Pourquoi ? », jamais un code seul`, { pq: i.pourquoi });
      await cap(pg, `${W}-sombre-introuvable`);

      // T (suite) — le toucher de l'article ouvre SA fiche (l'atelier sur ce dossier).
      await scanner(pg, [fichier('marquee', PH.marquee)]);
      if (tel) await pg.tap('[data-fgs-ouvrir]'); else await pg.click('[data-fgs-ouvrir]');
      const atelier = await pg.waitForFunction(() => !document.querySelector('[data-fgs]') || document.querySelector('[data-fgs]').getAttribute('data-n-etat') === 'sortie', null, { timeout: 4000 }).then(() => true, () => false);
      const atv = await pg.waitForSelector('[data-atv-ecran], [data-atv-titre]', { timeout: 15000 }).then(() => true, () => false);
      await pg.waitForTimeout(800);
      // La fiche ouverte est celle de CE dossier : son titre est dans un champ de la fiche (jamais un autre article).
      const titreFiche = await pg.evaluate(() => [...document.querySelectorAll('input, textarea')].map((x) => x.value).find((x) => /Basket/.test(x)) || '');
      dire(atelier && atv && /Basket montante grise/.test(titreFiche), `${v} · T toucher l'article ferme la feuille et ouvre SA fiche (l'atelier, son titre)`, { ferme: atelier, atelier: atv, titreFiche });
      await cap(pg, `${W}-sombre-fiche`);

      dire(!o.erreurs.length, `${v} · aucune erreur de page`, o.erreurs);
      await o.ctx.close().catch(() => {});
    }
    // Captures en CLAIR (390) quand SHOTS est posé : la feuille au verdict « trouvé » — rien n'y est jugé.
    if (SHOTS && LARGEURS.includes(390)) {
      const B = require('./_base-messages-stock.cjs');
      const b = J.base(); b.main[0].data.vrm_cle_marque = { v: 1, cle: CLE, at: '2026-12-01T09:00:00.000Z' }; b.main[0].data.vrm_fiches_neuves = FICHES; b.main[0].data.vrm_repub_main = REPUB;
      const o = await P.ouvrir(nav, { W: 390, sombre: false, dsf: 2, b, url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390) });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=menu`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg);
      await o.pg.waitForSelector('[data-menu-choix="scanner"]', { state: 'visible', timeout: 20000 }).catch(() => {}); await o.pg.tap('[data-menu-choix="scanner"]').catch(() => {}); await o.pg.waitForTimeout(500);
      if (await o.pg.waitForSelector('[data-fgs-menu]', { state: 'visible', timeout: 20000 }).then(() => true, () => false)) {
        await o.pg.tap('[data-fgs-menu]'); await o.pg.waitForSelector('[data-fgs]', { timeout: 15000 }).catch(() => {});
        await scanner(o.pg, [fichier('marquee', PH.marquee)]); await cap(o.pg, '390-clair-trouve');
      }
      await o.ctx.close().catch(() => {});
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)${SHOTS ? ' · captures : ' + SHOTS : ''}`);
  console.log(ko ? '❌ scanner-filigrane : rouge' : '✅ scanner-filigrane : tout est vert');
  process.exit(ko ? 1 : 0);
})();
