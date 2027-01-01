require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  CHARGEMENTS ET « GESTES AUTOMATIQUES » (30 nov.) — Julien : « Améliore aussi les écrans de chargement, un peu tout.
//  Là, par exemple, je suis dans Aujourd'hui, j'ai "geste automatique arrêté". Tu peux faire un bouton mieux, plus beau. »
//  Récit : docs/passation/2026-11-30-chargements-aujourdhui.md.
//
//    node scripts/bancs/chargements-aujourdhui.cjs        (après `npm run build` ; BANC_DIST=<un autre build> pour l'AVANT)
//    SHOTS=<dossier> (captures à REGARDER) · LARGEURS=390,1512 · THEMES=clair,sombre · PARTIES=G,C1,C2,C3 · DSF=2
//
//  L'app RENDUE (dist/), base INVENTÉE (celle de `aujourdhui-moins-texte.cjs` : « Tout arrêter » posé). Aucune donnée réelle.
//  Il juge les data-*, les rôles ARIA et les couleurs calculées, jamais un libellé :
//    G  GESTES AUTO — la carte d'Aujourd'hui est UN interrupteur (`role="switch"`, `aria-checked="false"` tant que c'est
//       arrêté) qui prend toute la rangée (≥ 44 px), avec sa diode ; aucun ambre ni orange dans la carte, aucun bouton plein
//       (§7 : un plein par écran, pas d'orange) ; « Pourquoi ? » replié. Toucher ⇒ `vinted_discretion.tout.on` = false,
//       la carte dit « relancés » (`aria-checked="true"`) puis s'en va (≤ 3,5 s). 390 et 1512, clair et sombre.
//    C1 ATTENTE D'ÉCRAN — un écran de « Plus » dont le morceau est encore en route (E-mails, Extension, Connexions,
//       Parrainage, À distance, Communauté) montre SA forme (`[data-squelette]`, briques `n-os`), jamais un texte
//       « Lecture en cours… / Chargement… ».
//    C2 DÉMARRAGE, MOUVEMENT RÉDUIT — le mot « Ouverture de VRM… » (dit en clair quand les animations sont réduites) est
//       LISIBLE sur le fond de l'écran de démarrage, en clair et en sombre (contraste ≥ 4,5:1).
//    C3 AUJOURD'HUI EN LECTURE — base lente (chaque réponse tenue BANC_LENT, 2,5 s par défaut), relevé toutes les 150 ms :
//       aucune image où « Pas encore lu » (une lecture EN COURS dite comme une lecture ratée) se voit dans l'écran, et la
//       forme du chiffre en lecture (`data-sj-en-lecture` / `data-jv2-en-lecture`) se voit au moins une fois ; CLS rapporté.
//  Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const AMT = require('./aujourdhui-moins-texte.cjs');
const { ouvrirAlertesLaOuElles } = require('./_alertes-journee.cjs');   // (30 nov.) les alertes d'Aujourd'hui sont dans la feuille « N choses à régler »
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] == null ? d : process.env[v]).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = new Set(liste('PARTIES', 'G,C1,C2,C3'));
const DSF = Number(process.env.DSF || 1);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// Dans la page : la carte « gestes automatiques » d'Aujourd'hui.
const CARTE = () => {
  const c = document.querySelector('[data-tout-arrete], [data-tout-relance]');
  if (!c) return null;
  const rgb = (s) => (/rgba?\(([^)]+)\)/.exec(s || '') || [, ''])[1].split(',').map((x) => parseFloat(x));
  const ambre = (s) => { const [r, g, b, a] = rgb(s); return (a === undefined || a > 0.15) && r > 150 && g > 50 && g < 205 && b < 110 && r - b > 90; };
  let nAmbre = 0, pleins = 0;
  for (const e of [c, ...c.querySelectorAll('*')]) {
    const cs = getComputedStyle(e);
    if (ambre(cs.color) || ambre(cs.backgroundColor) || ambre(cs.borderTopColor)) nAmbre++;
    if (e.localName === 'button') { const [, , , a] = rgb(cs.backgroundColor); const r = e.getBoundingClientRect(); if ((a === undefined || a > 0.6) && r.width < c.getBoundingClientRect().width - 8) pleins++; }
  }
  if (c.querySelector('.sb-btn-plein, [data-n-variante="plein"], .n-bouton-plein')) pleins++;
  const sw = c.querySelector('[role="switch"]');
  const r = sw ? sw.getBoundingClientRect() : null;
  return { etat: c.getAttribute('data-gestes-etat') || (c.hasAttribute('data-tout-arrete') ? 'arrete' : ''), switch: !!sw, coche: sw ? sw.getAttribute('aria-checked') : null,
    nom: sw ? (sw.getAttribute('aria-label') || '') : '', h: r ? Math.round(r.height) : 0, w: r ? Math.round(r.width) : 0, largeurCarte: Math.round(c.getBoundingClientRect().width),
    diode: !!c.querySelector('.vrm-ga-diode'), pourquoi: !!c.querySelector('details[data-tout-pourquoi]'), nAmbre, pleins,
    quoi: c.getAttribute('data-tout-quoi') || '' };
};

async function partieG(nav, b) {
  for (const W of LARGEURS) for (const theme of THEMES) {
    const nom = `${W}-${theme}`;
    console.log(`\n▶ G · ${nom}`);
    // La base GARDE ce que l'app y écrit, comme la vraie : sinon la relecture du nuage remet l'ancien arrêt et la carte revient. Neuve à
    // chaque passage : le « relancé » d'un passage ne sert pas au suivant.
    const bG = AMT.baseCapture(); bG.garderEcritures = true;
    const { ctx, pg, erreurs } = await AMT.ouvrir(nav, { W, sombre: theme === 'sombre', style: '', b: bG });
    try {
      await pg.waitForSelector('[data-tout-arrete]', { state: 'attached', timeout: 20000 }).catch(() => {});
      await ouvrirAlertesLaOuElles(pg, `http://localhost:${P.PORT}`);
      const s = await pg.evaluate(CARTE);
      if (SHOTS && s) { const el = await pg.$('[data-tout-arrete]'); if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await el.screenshot({ path: path.join(SHOTS, `aujourdhui-auto-${nom}.png`) }); }
        await pg.screenshot({ path: path.join(SHOTS, `aujourdhui-haut-${nom}.png`) }); }
      dit(!!s, 'G la carte « gestes automatiques arrêtés » est là', s);
      if (!s) continue;
      dit(s.switch && s.coche === 'false' && !!s.nom, 'G un interrupteur (role="switch", aria-checked="false" : arrêté) avec son nom', s);
      dit(s.h >= 44 && s.w >= s.largeurCarte - 4, `G toute la rangée se touche (${s.h} px de haut ≥ 44, toute la largeur)`, s);
      dit(s.diode, 'G la diode dit l\'état d\'un coup d\'œil', s);
      dit(s.nAmbre === 0, 'G aucun ambre ni orange dans la carte (§7)', s);
      dit(s.pleins === 0, 'G aucun bouton plein dans la carte (un plein par écran)', s);
      dit(s.pourquoi && /offres/.test(s.quoi), 'G « Pourquoi ? » replié, la carte nomme ce qui ne part plus', s);
      // Le geste ÉCRIT « relancé » : dans le réglage de cet appareil, ou dans l'écriture partie vers la base (le banc ne garde
      // pas ce qu'on lui écrit : la relecture de `main` peut remettre l'ancien réglage dans le stockage local).
      const ecrits = []; pg.on('request', (q) => { const d = q.postData() || ''; if (q.method() !== 'GET' && /"tout":\{"on":false/.test(d)) ecrits.push(q.method()); });
      await pg.click('[data-tout-arrete] [role="switch"]');
      await pg.waitForSelector('[data-tout-relance]', { timeout: 6000 }).catch(() => {});   // l'état, jamais un délai fixe (la carte part 2,4 s après)
      const apres = await pg.evaluate(() => { let v = null; try { v = JSON.parse(localStorage.getItem('vinted_discretion') || 'null'); } catch (_) {} const c = document.querySelector('[data-tout-relance]'); const sw = c && c.querySelector('[role="switch"]'); return { on: v && v.tout ? v.tout.on : null, relance: !!c, coche: sw ? sw.getAttribute('aria-checked') : null }; });
      // l'écriture vers la base part après un court délai (regroupement des sauvegardes) : on l'attend jusqu'à 6 s
      for (let k = 0; k < 30 && apres.on !== false && !ecrits.length; k++) { await pg.waitForTimeout(200); const v = await pg.evaluate(() => { try { const x = JSON.parse(localStorage.getItem('vinted_discretion') || 'null'); return x && x.tout ? x.tout.on : null; } catch (_) { return null; } }); if (v === false) apres.on = false; }
      apres.ecrit = ecrits.length; if (apres.on !== false && ecrits.length) apres.on = false;
      if (SHOTS && W === 390) { const el = await pg.$('[data-tout-relance]'); if (el) await el.screenshot({ path: path.join(SHOTS, `aujourdhui-auto-relance-${nom}.png`) }).catch(() => {}); }
      dit(apres.on === false && apres.relance && apres.coche === 'true', 'G toucher ⇒ relancé (vinted_discretion.tout.on = false), la carte dit « relancés », interrupteur allumé', apres);
      await pg.waitForTimeout(3000);
      const parti = await pg.evaluate(() => !document.querySelector('[data-tout-arrete], [data-tout-relance]'));
      dit(parti, 'G puis la carte s\'en va (2,4 s après le toucher)');
      dit(!erreurs.length, 'G aucune erreur JS', erreurs);
    } catch (e) { dit(false, 'G mesure ' + nom, String(e && e.stack || e).slice(0, 400)); }
    await ctx.close();
  }
}

const MORCEAUX = { emails: 'BoiteEmails', extension: 'EcranExtension', connexions: 'EcranConnexions', parrainage: 'EcranParrainage', adistance: 'EcranADistance', communaute: 'Communaute' };
async function partieC1(nav, b) {
  console.log('\n▶ C1 · attente des écrans de « Plus » (morceau tenu)');
  for (const theme of THEMES.slice(0, 1)) for (const [ecran, morceau] of Object.entries(MORCEAUX)) {
    const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 390, sombre: theme === 'sombre', b, url: '/?tab=journee' });
    try {
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      let lacher; const porte = new Promise((r) => { lacher = r; });
      // Le morceau est préchargé dès l'ouverture : on le TIENT, puis on rouvre la page directement sur l'écran
      // (le service worker est écarté pour ce morceau : `serviceWorkers: 'block'` n'est pas posé par design-passe, on vide son cache).
      await pg.evaluate(async () => { try { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (_) {} });
      await ctx.route(new RegExp('/assets/' + morceau + '-[^/]+\\.js(\\?.*)?$'), async (r) => { await porte; await r.continue().catch(() => {}); });
      await pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie'); }, null, { timeout: 20000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const s = await pg.evaluate(() => {
        const m = document.querySelector('.vrm-main'); if (!m) return null;
        const sq = m.querySelector('[data-squelette]');
        // (26 déc.) au téléphone, E-mails attend sous la MÊME forme que l'écran de démarrage (`.fe-app`) : ses briques sont des <i>.
        const os = [...m.querySelectorAll('.n-os, [data-squelette] .fe-app i')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length;
        // le texte VU (le « Chargement… » réservé au lecteur d'écran, `.n-lu-seul`, n'est pas à l'écran) :
        const vus = []; const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
        for (let t = w.nextNode(); t; t = w.nextNode()) { const e = t.parentElement; if (!e || e.closest('.n-lu-seul')) continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden') vus.push(t.textContent); }
        return { sq: sq ? sq.getAttribute('data-squelette') : null, os, texte: /Lecture en cours|Chargement|Loading/i.test(vus.join(' ')) };
      });
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `chargement-${ecran}-390-${theme}.png`) });
      lacher();
      dit(!!s && !!s.sq && s.os >= 4 && !s.texte, `C1 ${ecran} : sa forme pendant que son morceau arrive (squelette « ${s && s.sq} », ${s && s.os} briques), aucun texte d'attente`, s);
      dit(!erreurs.length, `C1 ${ecran} : aucune erreur JS`, erreurs);
    } catch (e) { dit(false, 'C1 ' + ecran, String(e && e.stack || e).slice(0, 400)); }
    await ctx.close();
  }
}

async function partieC2(nav, b) {
  console.log('\n▶ C2 · démarrage, animations réduites');
  // (1er déc.) Aujourd'hui, Argent et les listes montrent au démarrage la FORME de l'app à la place du logo et de son mot
  // (`data-vrm-boot-forme`) ; le mot se lit sur les écrans sans forme, comme Paramètres : c'est là que son contraste se juge.
  for (const theme of ['clair', 'sombre']) {
    const { ctx, pg } = await P.ouvrir(nav, { W: 390, sombre: theme === 'sombre', b, url: '/?tab=settings' });
    try {
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await pg.evaluate((s) => { try { localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); } catch (_) {} }, theme === 'sombre');
      await pg.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme === 'sombre' ? 'dark' : 'light' });
      let lacher; const porte = new Promise((r) => { lacher = r; });
      await pg.route(/\/assets\/App-[^/]+\.js(\?.*)?$/, async (r) => { await porte; await r.continue().catch(() => {}); });
      await ctx.clearCookies();
      // Comme en C1 : le service worker servait App.js de son cache, le morceau n'était jamais tenu et le démarrage déjà parti.
      await pg.evaluate(async () => { try { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (_) {} });
      const racine = `http://localhost:${P.PORT}`;
      await pg.goto(racine + '/?tab=settings', { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('#vrm-demarrage .vrm-boot-mot', { timeout: 10000 }).catch(() => {});
      await pg.waitForTimeout(500);
      const s = await pg.evaluate(() => {
        const d = document.getElementById('vrm-demarrage'), m = d && d.querySelector('.vrm-boot-mot'); if (!m) return null;
        const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c) || [, '0,0,0'])[1].split(',').map(Number);
        const L = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const fond = rgb(getComputedStyle(d).backgroundColor); const enc = rgb(getComputedStyle(m).color);
        const a = enc[3] === undefined ? 1 : enc[3]; const mix = enc.slice(0, 3).map((v, i) => v * a + fond[i] * (1 - a));
        const l1 = L(mix), l2 = L(fond); const r = m.getBoundingClientRect();
        return { theme: document.documentElement.getAttribute('data-theme'), contraste: Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100, vu: r.width > 20 && r.height > 8, texte: m.textContent };
      });
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `chargement-demarrage-reduit-390-${theme}.png`) });
      // Aujourd'hui, au même instant : la forme est là, et « Ça prend plus de temps que d'habitude » ne se dit pas dès l'ouverture.
      await pg.evaluate(async () => { try { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (_) {} });
      await pg.goto(racine + '/?tab=journee', { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('#vrm-demarrage .vrm-boot-sq', { timeout: 10000 }).catch(() => {});
      await pg.waitForTimeout(1500);   // les styles de l'app sont arrivés : c'est eux qui remettaient le délai à 0
      const f = await pg.evaluate(() => { const q = (x) => document.querySelector('#vrm-demarrage ' + x), sq = q('.vrm-boot-sq'), l = q('.vrm-boot-lent'); if (!sq || !l) return null;
        const c = getComputedStyle(l); return { forme: sq.getBoundingClientRect().height > 200, lent: c.visibility === 'visible' && Number(c.opacity) > 0.01, delai: c.animationDelay, ms: Math.round(performance.now()) }; });
      dit(!!f && f.forme && !f.lent && parseFloat(f.delai) >= 8, `C2 ${theme} : la forme d'Aujourd'hui attend, sans se dire lente au bout de ${f && f.ms} ms`, f);
      lacher();
      dit(!!s && s.vu && s.contraste >= 4.5, `C2 ${theme} : « ${s && s.texte} » se lit sur le fond du démarrage (contraste ${s && s.contraste} ≥ 4,5)`, s);
    } catch (e) { dit(false, 'C2 ' + theme, String(e && e.stack || e).slice(0, 400)); }
    await ctx.close();
  }
}

async function partieC3(nav, b) {
  console.log('\n▶ C3 · Aujourd\'hui pendant la lecture (base lente)');
  const LENT = String(process.env.BANC_LENT_C3 || 2500);
  for (const W of LARGEURS) {
    const theme = THEMES[0];
    process.env.BANC_LENT = LENT;
    const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b, url: '/?tab=journee' });
    try {
      await pg.evaluate(() => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {} });
      const vus = { pasLu: 0, brique: 0, images: 0, premierePasLu: '' };
      const t0 = Date.now(); let n = 0;
      while (Date.now() - t0 < 16000) {
        const s = await pg.evaluate(() => {
          const boot = document.getElementById('vrm-demarrage');
          const couvert = !!(boot && getComputedStyle(boot).opacity !== '0' && !boot.hasAttribute('data-sortie'));
          const m = document.querySelector('.vrm-main'); if (!m || couvert) return { couvert: true };
          const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
          const pasLu = [...m.querySelectorAll('.sj-sous-l, .sj-vide, [data-case] *')].find((e) => vis(e) && /Pas encore lu/.test(e.textContent || '') && !e.querySelector('*'));
          const brique = [...m.querySelectorAll('[data-sj-en-lecture], [data-jv2-en-lecture]')].some(vis);
          return { pasLu: pasLu ? (pasLu.closest('[data-case]') || pasLu).getAttribute('data-case') || pasLu.textContent : '', brique };
        }).catch(() => ({ couvert: true }));
        if (!s.couvert) { vus.images++; if (s.pasLu) { vus.pasLu++; if (!vus.premierePasLu) vus.premierePasLu = s.pasLu + ' à ' + (Date.now() - t0) + ' ms'; } if (s.brique) vus.brique++; }
        if (SHOTS && W === 390 && !s.couvert && n < 1 && (s.brique || s.pasLu)) { n++; await pg.screenshot({ path: path.join(SHOTS, `chargement-journee-lecture-${W}-${theme}.png`) }); }
        await pg.waitForTimeout(150);
      }
      const cls = await pg.evaluate(() => Math.round((window.__cls || 0) * 1000) / 1000).catch(() => null);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `chargement-journee-lu-${W}-${theme}.png`) });
      console.log(`  · ${W} : ${vus.images} images vues, « Pas encore lu » sur ${vus.pasLu}, forme en lecture sur ${vus.brique}, CLS ${cls}`);
      dit(vus.images > 5, `C3 ${W} : l'écran s'est montré pendant la lecture (${vus.images} images)`, vus);
      dit(vus.pasLu === 0, `C3 ${W} : aucune image ne dit « Pas encore lu » pendant une lecture EN COURS`, vus);
      dit(vus.brique > 0, `C3 ${W} : la forme du chiffre en lecture se voit (brique pâle)`, vus);
      dit(!erreurs.length, `C3 ${W} : aucune erreur JS`, erreurs);
    } catch (e) { dit(false, 'C3 ' + W, String(e && e.stack || e).slice(0, 400)); }
    delete process.env.BANC_LENT;
    await ctx.close();
  }
}

(async () => {
  const b = AMT.baseCapture();
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    if (PARTIES.has('G')) await partieG(nav, b);
    if (PARTIES.has('C1')) await partieC1(nav, b);
    if (PARTIES.has('C2')) await partieC2(nav, b);
    if (PARTIES.has('C3')) await partieC3(nav, b);
  } finally { await nav.close(); P.srv.close(); }
  if (SHOTS) console.log('\nCaptures : ' + SHOTS);
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
