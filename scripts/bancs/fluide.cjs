require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « QUE TOUT SOIT FLUIDE » (9 déc. — Julien : « que tout soit fluide », comme une application classique).
//  Récit : docs/passation/2026-12-09-fluide.md
//
//    npm run build && node scripts/bancs/fluide.cjs            BANC_DIST=<dist> · CPU=4 · CAS=O,G,T,D,R,P,H · SHOTS=<dossier>
//    JSON=<fichier> (les chiffres) · MUTATION=sans-argent (Argent retiré des écrans gardés, sur le MÊME build : G doit rougir)
//
//  Comme chez lui : téléphone 390 × 844, tactile, processeur ×4 (CDP) ; ordinateur 1512. Base INVENTÉE au volume (3 comptes,
//  ~1 000 annonces en ligne, 1 500 ventes — `_base-volume`), servie par le harnais de design-passe ; rien ne sort (garde réseau).
//  Il MESURE et JUGE :
//    O · ouverture : le fond de la première image est le gris ardoise (#22262B depuis le 13 déc. ; noir v4 avant, défaut sombre) — html, body, écran de démarrage —
//        jamais blanc ni gris ; manifeste au même noir ; temps jusqu'au premier écran utile (Aujourd'hui posé) rapporté ;
//    G · onglets déjà vus : chacun des 5 onglets de la barre, revisité par la barre, revient TEL QUEL (le même nœud d'écran :
//        aucun remontage, aucun recalcul), sans aucune image de squelette ni image vide (< 20 signes) pendant le passage ;
//        temps jusqu'au contenu rapporté (médiane) et jugé ≤ SEUIL_G_MS (défaut 1 500, large : machine partagée) ;
//    T · retour d'appui : l'onglet touché s'allume (aria-current) en ≤ 100 ms (médiane) ;
//    D · défilement d'une liste longue (Annonces, ~1 000) : ≥ 45 images/s au doigt, plus longue tâche ≤ 150 ms (rapporté finement) ;
//    R · l'onglet actif retouché : liste défilée ⇒ elle remonte (doux ; instantané en mouvement réduit) SANS fermer la
//        sous-page ; déjà en haut ⇒ rien ne bouge et la sous-page se ferme (`vrm:onglet-retouche`) ; à l'ordinateur, la
//        barre latérale fait de même ;
//    P · tirer pour actualiser (Aujourd'hui, au doigt, en haut) : le cercle paraît sans rien pousser, relâché il relance la
//        lecture EXISTANTE de `main` (version scalaire) et rien vers un autre hôte ; il s'efface ;
//    H · hors ligne : les dernières infos restent affichées, un point GRIS sur la bulle (téléphone) / la cloche (ordinateur),
//        une ligne « Hors ligne » dans la feuille de la cloche, aucun bandeau neuf ; de retour en ligne, le point s'en va.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquer } = require(path.join(__dirname, '_base-volume.cjs'));
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const CPU = Number(process.env.CPU || 4);
const CAS = new Set(String(process.env.CAS || 'O,G,T,D,R,P,H').split(','));
const SEUIL_G_MS = Number(process.env.SEUIL_G_MS || 1500);
const SHOTS = process.env.SHOTS || '';
const MUTATION = process.env.MUTATION || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0; const KO = []; const sortie = {};
const dit = (bon, quoi, detail = '') => { if (bon) ok++; else { ko++; KO.push(quoi); } console.log((bon ? '  ✅ ' : '  ❌ ') + quoi + (detail ? ' — ' + detail : '')); };
const rapporte = (quoi) => console.log('  · ' + quoi);
const med = (L) => { const a = L.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null; };

// `formeReelle` : les N° sous les noms que l'app lit (sans lui, 2 500 annonces arrivent SANS N° et la numérotation réécrit tout à chaque passage : un écran gardé périmé par la base, pas par l'app).
function base() {
  const b = fabriquer({ comptes: 3, annonces: Number(process.env.ANNONCES) || 2500, ventes: Number(process.env.VENTES) || 1500, formeReelle: true });
  const m = b.main[0].data;
  const at = '2026-11-01T10:00:00.000Z';
  m.vrm_bienvenue_vue = { at }; m.vrm_visite_vue = { at }; m.vrm_je_vends = { choix: 'sneakers', at };
  m.vrm_configuration = { etat: 'fait', at, statut: null, version: 1 };
  m.vrm_plateformes_affichees = { sites: ['vinted'], at };
  m.vrm_parcours = { etat: 'fini', at }; m.vrm_bilan_minute = { vu: at, fin: 'vu' };
  return b;
}
const ONGLETS = ['annonces', 'ventes', 'achats', 'compta', 'journee'];
const selOnglet = (o) => (o === 'annonces' ? '[data-n-onglet="paires"]:visible, [data-n-onglet="annonces"]:visible, [data-nav-entree="annonces"]:visible' : `[data-n-onglet="${o}"]:visible, [data-nav-entree="${o}"]:visible`);
const pret = (pg, id, ms = 60000) => pg.waitForSelector(`.vrm-main [data-attente-ecran="${id}"][data-attente="pret"], .vrm-main [data-attente-ecran="${id}"][data-attente="plafond"]`, { timeout: ms, state: 'attached' }).then((h) => (h ? h.dispose() : null)).catch(() => {});
const calme = (pg, sans = 1200, max = 20000) => pg.evaluate(([sans, max]) => new Promise((ok) => { let der = performance.now(); try { new PerformanceObserver((l) => { if (l.getEntries().length) der = performance.now(); }).observe({ type: 'longtask' }); } catch (_) {} const t0 = performance.now(); const iv = setInterval(() => { if (performance.now() - der > sans || performance.now() - t0 > max) { clearInterval(iv); ok(); } }, 100); }), [sans, max]).catch(() => {});
async function cdpDe(pg) { const c = await pg.context().newCDPSession(pg); await c.send('Emulation.setCPUThrottlingRate', { rate: CPU }).catch(() => {}); return c; }

// Sondes posées AVANT tout script : l'échantillonneur par image (squelette, vide), l'allumage d'onglet, les tâches longues.
const SONDES = () => {
  window.__fl = { longues: [], allume: [], saves: [] };
  // Chaque écriture qui rend les écrans gardés périmés (même règle que src/ecransGardes.jsx : ni `inchange`, ni distante neutre), datée.
  addEventListener('vrm:save', (e) => { const d = e && e.detail; if (d && d.inchange === true) return; if (d && !d.distant && ['vinted_analyse_open', 'vinted_tips_open', 'vinted_off_open', 'vrm_reprise_ecrans', 'vrm_a_trancher'].includes(d.k)) return; let n = null; try { const v = localStorage.getItem(String(d && d.k)); n = v == null ? null : v.length; } catch (_) {} window.__fl.saves.push({ k: String(d && d.k || '?') + (d && d.distant ? '(distant)' : '') + (n == null ? '' : ':' + n), t: performance.now() }); if (window.__fl.saves.length > 600) window.__fl.saves.shift(); });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__fl.longues.push({ t: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  let tDown = 0;
  addEventListener('pointerdown', () => { tDown = performance.now(); }, true);
  addEventListener('click', (e) => { const t0 = tDown || performance.now(); const b = e.target && e.target.closest && e.target.closest('[data-n-onglet], [data-nav-entree]'); if (!b) return;
    const f = () => { if (b.getAttribute('aria-current') === 'page' || b.getAttribute('aria-selected') === 'true' || b.matches('.is-actif,[data-actif]')) { window.__fl.allume.push(Math.round(performance.now() - t0)); return; } if (performance.now() - t0 < 5000) requestAnimationFrame(f); }; requestAnimationFrame(f); }, true);
  window.__flEchantillon = (ms) => new Promise((ok) => {
    const t0 = performance.now(); const r = { sq: 0, vide: 0, images: 0 };
    const f = () => {
      const m = document.querySelector('.vrm-main'); r.images++;
      if (m) {
        if ([...m.querySelectorAll('.n-os, .vrm-skeleton, [data-place-attente], .vrm-sq-barre')].some((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight; })) r.sq++;
        if ((m.innerText || '').replace(/\s+/g, '').length < 20) r.vide++;
      }
      if (performance.now() - t0 < ms) requestAnimationFrame(f); else ok(r);
    };
    requestAnimationFrame(f);
  });
};

async function toucher(pg, sel, tel) { await pg.locator(sel).first()[tel ? 'tap' : 'click']({ timeout: 15000 }); }

(async () => {
  const b = base();
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  console.log(`Banc fluide · ${path.relative(process.cwd(), DIST) || DIST} · CPU ×${CPU}${MUTATION ? ' · MUTATION ' + MUTATION : ''}`);
  try {
    // ── O. L'ouverture (fichiers du build, sans navigateur) ──
    if (CAS.has('O')) {
      const man = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
      dit(/^#22262B$/i.test(man.background_color) && /^#22262B$/i.test(man.theme_color), 'O manifeste : lancement au gris ardoise (13 déc.)', man.background_color + ' / ' + man.theme_color);
    }
    // ════ Téléphone ════
    {
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 390, b, url: '/?tab=journee', sombre: true, ls: { vrm_apparence: '"sombre"' } });
      await pg.addInitScript(SONDES);
      // Toutes les FORMES de lecture de notre base vues depuis l'ouverture (chemin + select, sans Range ni dates) : tirer pour
      // actualiser ne doit relancer que des lectures que l'app fait déjà.
      const forme = (u) => { try { const x = new URL(u); const q = [...x.searchParams.entries()].filter(([k]) => ['id', 'select', 'key'].includes(k)).map(([k, v]) => k + '=' + v.replace(/\d{4}-\d\d-\d\dT[^&,)]*/g, 'T')).sort().join('&'); return x.pathname + '?' + q; } catch (_) { return u; } };
      const formesVues = new Set();
      pg.on('request', (rq) => { const u = rq.url(); if (/\/rest\/v1\//.test(u) && rq.method() === 'GET') formesVues.add(forme(u)); });
      if (MUTATION === 'sans-argent') await pg.addInitScript(() => { window.__VRM_ECRANS_GARDABLES = ['journee', 'achats', 'ventes', 'annonces']; window.__VRM_MAX_GARDES = 4; });
      const cdp = await cdpDe(pg);
      const t0 = Date.now();
      await pg.reload({ waitUntil: 'domcontentloaded' });
      const fonds = await pg.evaluate(() => ({ html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, boot: (() => { const d = document.getElementById('vrm-demarrage'); return d ? getComputedStyle(d).backgroundColor : null; })() })).catch(() => null);
      await pret(pg, 'journee', 90000);
      const tPret = Date.now() - t0;
      sortie.ouverture_ms = tPret;
      if (CAS.has('O')) {
        const noir = (c) => c === 'rgb(34, 38, 43)';   // (13 déc.) le gris ardoise de « Relier » (avant : le noir v4 #0B0B0D)
        dit(fonds && noir(fonds.html) && noir(fonds.body) && (fonds.boot == null || noir(fonds.boot)), 'O la première image est au noir v4 (html, body, démarrage) : aucun flash blanc ni gris', JSON.stringify(fonds));
        rapporte(`O premier écran utile (Aujourd'hui posé) : ${tPret} ms (CPU ×${CPU}, rechargement)`);
      }
      await calme(pg, 1500, 30000);
      // ── G. Les 5 onglets vus une fois, puis revisités ──
      if (CAS.has('G') || CAS.has('T')) {
        for (const o of ONGLETS) { await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const q = (window.__flQuitte = window.__flQuitte || {}); if (m) q[(m.getAttribute('data-ecran') || '').replace(/^paires$/, 'annonces')] = performance.now(); }); await toucher(pg, selOnglet(o), true).catch(() => {}); await pret(pg, o); await calme(pg, 1200, 20000);
          await pg.evaluate((o) => { const e = document.querySelector(`.vrm-main [data-attente-ecran="${o}"]`); if (e) e.__flMarque = o; }, o); }
      }
      if (CAS.has('G') || CAS.has('T')) {
        const res = {};
        // Des tours de RODAGE d'abord (non jugés) : les écritures qui naissent UNE fois après la première lecture (colis prêts,
        // argent à revenir, N° relus, journal des vues…) changent vraiment les données — un écran refait alors est honnête. Le
        // rodage s'arrête au premier tour où les 5 onglets reviennent tels quels (au plus 4 tours : une écriture refaite à CHAQUE
        // passage, comme la publication des retours d'avant le 9 déc., ne se calme jamais). Puis 2 tours jugés.
        let rodage = 0, calmeAtteint = false;
        for (let tour = 0; tour < 99; tour++) {
          if (!calmeAtteint && rodage >= 4) calmeAtteint = true;
          const juge = calmeAtteint; let tousRevenus = true;
          if (juge && (res[ONGLETS[0]] || []).length >= 2) break;
          for (const o of ONGLETS) {
          await pg.evaluate(() => { window.__fl.allume = []; });
          const ech = pg.evaluate(() => window.__flEchantillon(1800));
          const ta = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const q = (window.__flQuitte = window.__flQuitte || {}); if (m) q[(m.getAttribute('data-ecran') || '').replace(/^paires$/, 'annonces')] = performance.now(); return performance.now(); });
          await toucher(pg, selOnglet(o), true).catch(() => {});
          const tU = await pg.evaluate(([o, ta]) => new Promise((ok) => { const f = () => { const e = document.querySelector(`.vrm-main [data-attente-ecran="${o}"]`); const r = e && e.getBoundingClientRect(); if (e && r.height > 0 && /pret|plafond/.test(e.getAttribute('data-attente') || '')) return ok(Math.round(performance.now() - ta)); if (performance.now() - ta > 8000) return ok(null); requestAnimationFrame(f); }; f(); }), [o, ta]);
          const e = await ech;
          const meme = await pg.evaluate((o) => { const e = document.querySelector(`.vrm-main [data-attente-ecran="${o}"]`); return !!(e && e.__flMarque === o); }, o);
          const al = await pg.evaluate(() => window.__fl.allume.slice());
          if (!meme) tousRevenus = false;
          if (!meme) rapporte(`G ${o}${juge ? '' : ' (rodage ' + (rodage + 1) + ')'} remonté — écrit depuis qu'on l'a quitté : ${await pg.evaluate((o) => { const t = (window.__flQuitte || {})[o] || 0; return [...new Set(window.__fl.saves.filter((x) => x.t >= t).map((x) => x.k))].slice(0, 24).join(', ') || '(rien : navigation ou âge)'; }, o)}`);
          if (juge) (res[o] = res[o] || []).push({ tU, meme, sq: e.sq, vide: e.vide, allume: al[0] == null ? null : al[0] });
          await pg.evaluate((o) => { const e = document.querySelector(`.vrm-main [data-attente-ecran="${o}"]`); if (e) e.__flMarque = o; }, o);
          await calme(pg, 1000, 15000);
          }
          if (!juge) { rodage++; if (tousRevenus) calmeAtteint = true; }
        }
        sortie.rodage = rodage;
        rapporte(`G rodage : ${rodage} tour(s) avant le calme`);
        sortie.onglets = res;
        for (const o of ONGLETS) {
          const L = res[o] || [];
          if (CAS.has('G')) {
            dit(L.length && L.every((x) => x.meme), `G ${o} : revisité par la barre, l'écran revient tel quel (aucun remontage)`, L.map((x) => (x.meme ? 'revenu' : 'REMONTÉ')).join(', '));
            dit(L.length && L.every((x) => !x.sq && !x.vide), `G ${o} : aucune image de squelette ni image vide pendant le passage`, L.map((x) => `sq ${x.sq} · vide ${x.vide}`).join(' ; '));
            const m = med(L.map((x) => x.tU));
            dit(m != null && m <= SEUIL_G_MS, `G ${o} : contenu montré, médiane ${m} ms ≤ ${SEUIL_G_MS}`, L.map((x) => x.tU).join(', '));
          }
        }
        if (CAS.has('T')) { const a = med(Object.values(res).flat().map((x) => x.allume)); sortie.allume_ms = a; dit(a != null && a <= 100, `T retour d'appui : l'onglet touché s'allume, médiane ${a} ms ≤ 100`); }
      }
      // ── D. Défilement d'Annonces au doigt ──
      if (CAS.has('D')) {
        await toucher(pg, selOnglet('annonces'), true).catch(() => {}); await pret(pg, 'annonces'); await calme(pg, 1200, 20000);
        const n = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (!m) return 0; const g = new Map(); for (const e of m.querySelectorAll('*')) { const h = e.offsetHeight; if (h < 40 || h > 140 || !e.parentElement) continue; const c = e.parentElement; g.set(c, (g.get(c) || 0) + 1); } return Math.max(0, ...g.values()); });
        await pg.evaluate(() => { window.__flImg = []; window.__fl.longues = []; let d = performance.now(); const f = () => { const t = performance.now(); window.__flImg.push(t - d); d = t; if (window.__flImg.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
        for (let i = 0; i < 6; i++) { await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: 600, yDistance: -700, speed: 2500, gestureSourceType: 'touch' }).catch(() => {}); }
        const r = await pg.evaluate(() => { const I = window.__flImg.slice(5); const tot = I.reduce((a, b) => a + b, 0); return { fps: Math.round(I.length / (tot / 1000)), pire: Math.round(Math.max(0, ...window.__fl.longues.map((x) => x.d))), p95: Math.round(I.slice().sort((a, b) => a - b)[Math.floor(I.length * 0.95)] || 0) }; });
        sortie.defilement = { ...r, rangees: n };
        dit(r.fps >= 45, `D défilement d'Annonces (${n} rangées dans la plus longue liste posée) : ${r.fps} images/s ≥ 45 (image p95 ${r.p95} ms)`);
        dit(r.pire <= 150, `D défilement : plus longue tâche ${r.pire} ms ≤ 150`);
      }
      // ── R. L'onglet actif retouché (téléphone) ──
      if (CAS.has('R')) {
        // L'onglet de la liste la plus longue (Ventes ; sinon Annonces) : il faut pouvoir défiler de 900 px.
        let oR = 'ventes';
        for (const o of ['ventes', 'annonces']) { oR = o; await toucher(pg, selOnglet(o), true).catch(() => {}); await pret(pg, o); await calme(pg, 1000, 15000);
          const haut = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m ? m.scrollHeight - m.clientHeight : 0; }); rapporte(`R ${o} : ${haut} px à défiler`); if (haut > 1200) break; }
        const selR = selOnglet(oR);
        const def = () => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return Math.round(m && m.scrollHeight > m.clientHeight + 1 ? m.scrollTop : (document.scrollingElement || document.documentElement).scrollTop); });
        await pg.evaluate(() => { window.__flRetouche = 0; addEventListener('vrm:onglet-retouche', () => { window.__flRetouche++; }); const m = document.querySelector('.vrm-main'); const d = m && m.scrollHeight > m.clientHeight + 1 ? m : document.scrollingElement; d.scrollTop = 900; });
        await attendre(300);
        const avant = await def();
        await toucher(pg, selR, true).catch(() => {});
        await attendre(1500);
        const apres = await def();
        const r1 = await pg.evaluate(() => window.__flRetouche);
        dit(avant > 300 && apres <= 1, `R liste défilée (${avant} px) + onglet actif retouché ⇒ remonte en haut (${apres} px)`);
        dit(r1 === 0, 'R …sans fermer la sous-page (la remontée seule)', `retouches ${r1}`);
        await toucher(pg, selR, true).catch(() => {});
        await attendre(500);
        const r2 = await pg.evaluate(() => window.__flRetouche);
        dit(r2 === 1 && (await def()) <= 1, 'R déjà en haut ⇒ rien ne bouge, la sous-page se ferme (vrm:onglet-retouche)', `retouches ${r2}`);
        // Mouvement réduit : instantané.
        await pg.emulateMedia({ reducedMotion: 'reduce' });
        await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const d = m && m.scrollHeight > m.clientHeight + 1 ? m : document.scrollingElement; d.scrollTop = 900; });
        await attendre(200);
        await toucher(pg, selR, true).catch(() => {});
        await attendre(120);
        dit((await def()) <= 1, 'R mouvement réduit : la remontée est instantanée (≤ 120 ms)');
        await pg.emulateMedia({ reducedMotion: 'no-preference' });
      }
      // ── P. Tirer pour actualiser ──
      if (CAS.has('P')) {
        await toucher(pg, selOnglet('journee'), true).catch(() => {}); await pret(pg, 'journee'); await calme(pg, 1500, 20000);
        await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 0; (document.scrollingElement || document.documentElement).scrollTop = 0; });
        const lectures = []; const autres = [];
        const ecoute = (rq) => { const u = rq.url(); if (/\/rest\/v1\//.test(u)) lectures.push(u); else if (!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u) && !/^data:|^blob:/.test(u)) autres.push(u); };
        await attendre(2500);
        const avantTirer = new Set(formesVues);
        pg.on('request', ecoute);
        const repere = await pg.evaluate(() => { const e = document.querySelector('.vrm-main [data-attente-ecran="journee"]'); return e ? Math.round(e.getBoundingClientRect().top) : null; });
        const doigt = async (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }] });
        const diag = await pg.evaluate(() => { const c = document.elementFromPoint(195, 260); const m = document.querySelector('.vrm-main'); const hauts = []; for (let e = c; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0) hauts.push((e.className || e.tagName) + ':' + e.scrollTop); return { cible: c && (c.className || c.tagName), dansMain: !!(m && c && m.contains(c)), ecran: m && m.getAttribute('data-ecran'), modales: [...document.querySelectorAll('[aria-modal="true"]')].map((x) => x.className || x.tagName), hauts, doc: (document.scrollingElement || document.documentElement).scrollTop, toucher: 'ontouchstart' in window }; });
        rapporte('P sous le doigt : ' + JSON.stringify(diag));
        await doigt('touchStart', 260);
        let vu = null, pendant = null;
        for (let y = 270; y <= 460; y += 10) { await doigt('touchMove', y); await attendre(16); }
        vu = await pg.evaluate(() => { const t = document.querySelector('.vrm-tirer'); return t ? { etat: t.getAttribute('data-tirer'), op: Number(getComputedStyle(t).opacity), pos: getComputedStyle(t).position } : null; });
        pendant = await pg.evaluate(() => { const e = document.querySelector('.vrm-main [data-attente-ecran="journee"]'); return e ? Math.round(e.getBoundingClientRect().top) : null; });
        await doigt('touchEnd', 460);
        const tourne = await pg.evaluate(() => { const t = document.querySelector('.vrm-tirer'); return t && t.getAttribute('data-tirer'); });
        await attendre(3000);
        const finEtat = await pg.evaluate(() => { const t = document.querySelector('.vrm-tirer'); return t && t.getAttribute('data-tirer'); });
        pg.off('request', ecoute);
        sortie.tirer = { vu, tourne, finEtat, lectures: lectures.length, autres };
        dit(!!vu && vu.etat === 'pret' && vu.op > 0.9 && vu.pos === 'fixed', 'P le doigt tire en haut d’Aujourd’hui : le petit cercle paraît (position fixe), prêt au seuil', JSON.stringify(vu));
        dit(repere != null && pendant === repere, 'P …il ne pousse rien (le haut de l’écran ne bouge pas)', `${repere} → ${pendant}`);
        const neuves = [...new Set(lectures.map(forme))].filter((f) => !avantTirer.has(f));
        rapporte('P lectures relancées : ' + [...new Set(lectures.map(forme))].slice(0, 8).join(' | '));
        dit(/^actualise/.test(tourne || '') && lectures.length > 0, 'P relâché : il tourne et relance des lectures de la base', `état ${tourne} · ${lectures.length} lecture(s)`);
        dit(!neuves.length, 'P …seulement des lectures que l’app faisait déjà (aucune forme neuve)', neuves.slice(0, 3).join(' | '));
        dit(!autres.length, 'P aucune requête vers un autre hôte (aucun site, §3)', autres.slice(0, 3).join(' '));
        dit(finEtat === 'repos', 'P puis il s’efface', String(finEtat));
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); }
      }
      // ── H. Hors ligne (téléphone) ──
      // Annonces garde l'écran vivant hors ligne (Aujourd'hui et les onglets de colis ont leur vue hors ligne DÉDIÉE — photo de la
      // dernière lecture complète, bancs hors-ligne / hors-reseau : règle existante, non jugée ici).
      if (CAS.has('H')) {
        await toucher(pg, selOnglet('annonces'), true).catch(() => {}); await pret(pg, 'annonces'); await calme(pg, 1000, 15000);
        const signes = () => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m ? (m.innerText || '').replace(/\s+/g, '').length : 0; });
        const bandeaux = () => pg.evaluate(() => [...document.querySelectorAll('[role="alert"], [class*="bandeau"], [data-bandeau]')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 300 && r.height > 0; }).length);
        const pointVu = () => pg.evaluate(() => { const b = [...document.querySelectorAll('[data-hors-ligne-point]')].find((x) => x.getBoundingClientRect().width > 0); const p = b && b.querySelector('[data-coin-hors-ligne]'); const r = p && p.getBoundingClientRect(); return { porteur: b ? (b.getAttribute('aria-label') || '') : null, point: !!(r && r.width > 0), couleur: p ? getComputedStyle(p).backgroundColor : null }; });
        const s0 = await signes(), b0 = await bandeaux();
        await ctx.setOffline(true);
        await attendre(800);
        const point = await pointVu();
        const s1 = await signes(), b1 = await bandeaux();
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, 'H-hors-ligne-390.png') }); }
        const gris = (c) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(c || ''); return !!m && Math.max(+m[1], +m[2], +m[3]) - Math.min(+m[1], +m[2], +m[3]) <= 12; };
        dit(point.point && gris(point.couleur), 'H hors ligne : un petit point GRIS sur le rond du haut (aucun bandeau)', JSON.stringify(point));
        dit(s1 >= s0 * 0.9 && s0 > 50, 'H les dernières infos restent affichées (Annonces)', `${s0} → ${s1} signes`);
        dit(b1 <= b0, 'H aucun bandeau neuf', `${b0} → ${b1}`);
        await toucher(pg, selOnglet('journee'), true).catch(() => {}); await attendre(1500);
        const pointJ = await pointVu();
        dit(pointJ.point, 'H Aujourd’hui hors ligne : le point gris est sur la bulle', JSON.stringify(pointJ));
        await ctx.setOffline(false);
        await attendre(1200);
        const parti = await pg.evaluate(() => !document.querySelector('[data-coin-hors-ligne]'));
        dit(parti, 'H de retour en ligne, le point s’en va');
      }
      if (erreurs.length) console.log('  erreurs de page (téléphone) : ' + erreurs.slice(0, 3).join(' | '));
      dit(!erreurs.length, 'aucune erreur de page (téléphone)');
      await ctx.close();
    }
    // ════ Ordinateur ════
    if (CAS.has('R') || CAS.has('H')) {
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 1512, b, url: '/?tab=ventes', sombre: true });
      await pret(pg, 'ventes', 90000); await calme(pg, 1500, 30000);
      if (CAS.has('R')) {
        const def = () => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return Math.round(m && m.scrollHeight > m.clientHeight + 1 ? m.scrollTop : (document.scrollingElement || document.documentElement).scrollTop); });
        await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const d = m && m.scrollHeight > m.clientHeight + 1 ? m : document.scrollingElement; d.scrollTop = 900; });
        await attendre(300);
        const avant = await def();
        const entree = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-rail-natif] [data-nav-entree="ventes"]')]; return { n: e.length, visibles: e.filter((x) => x.getBoundingClientRect().width > 0).length, courant: e.map((x) => x.getAttribute('aria-current')).join(','), ecran: (document.querySelector('.vrm-main') || { getAttribute: () => null }).getAttribute('data-ecran') }; });
        rapporte('R ordinateur, entrée : ' + JSON.stringify(entree));
        await pg.locator('[data-rail-natif] [data-nav-entree="ventes"]:visible').first().click({ timeout: 10000 }).catch((e) => rapporte('R clic raté : ' + String(e).slice(0, 160)));
        await attendre(1500);
        const apres = await def();
        dit(avant > 300 && apres <= 1, `R ordinateur : l'entrée active de la barre latérale retouchée ⇒ remonte (${avant} → ${apres} px)`);
      }
      if (CAS.has('H')) {
        // La cloche de l'ordinateur vit dans la barre du haut des écrans (Ventes et Aujourd'hui ont leur propre tête) : Annonces.
        await pg.locator('[data-rail-natif] [data-nav-entree="annonces"]:visible').first().click({ timeout: 10000 }).catch(() => {});
        await pret(pg, 'annonces', 60000); await calme(pg, 1000, 15000);
        await ctx.setOffline(true);
        await attendre(800);
        const cloche = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-tete-cloche], [data-centre-notifs-cloche]')].find((x) => x.getBoundingClientRect().width > 0); return c ? { point: !!c.querySelector('[data-coin-hors-ligne]'), libelle: c.getAttribute('aria-label') } : null; });
        dit(!!cloche && cloche.point, 'H ordinateur : un point gris sur la cloche', JSON.stringify(cloche));
        await pg.locator('[data-tete-cloche]:visible, [data-centre-notifs-cloche]:visible').first().click({ timeout: 10000 }).catch(() => {});
        const ligne = await pg.waitForSelector('[data-centre-notifs] [data-ligne-hors-ligne]', { timeout: 8000 }).then(() => true).catch(() => false);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'H-cloche-1512.png') });
        dit(ligne, 'H ordinateur : la feuille de la cloche dit « Hors ligne » en une ligne');
        await ctx.setOffline(false);
      }
      dit(!erreurs.length, 'aucune erreur de page (ordinateur)', erreurs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'banc interrompu : ' + String(e && e.stack || e).slice(0, 400)); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(sortie, null, 1));
  await nav.close(); P.srv.close();
  console.log(ko ? `\n❌ banc fluide : ${ok} OK · ${ko} KO\n   · ${KO.join('\n   · ')}` : `\n✅ banc fluide : ${ok} OK`);
  process.exit(ko ? 1 : 0);
})();
