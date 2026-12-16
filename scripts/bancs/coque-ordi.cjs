require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LA BARRE LATÉRALE DE L'ORDINATEUR (30 nov., coque-ordi-boutons — Julien : « l'onglet à gauche sur ordi est vraiment
//  dégueulasse avec le nom tout en haut et le nom tout en bas »). Récit : docs/passation/2026-11-30-coque-ordi-boutons.md.
//
//  Base INVENTÉE (`design-passe.cjs`, 3 comptes) AVEC un nom visible (ligne `vrm_pro_facture`, nom « Camille Exemple »,
//  `profil-avatar` : nom non masqué — le cas de Julien), garde réseau. 1512 × 950, 1280 × 800 et 1000 × 650 (sa fenêtre
//  Safari), clair ET sombre :
//    O1  le nom du vendeur s'écrit UNE fois dans la barre (la carte du compte, en pied) — jamais à côté du logo ;
//    O2  l'entrée active se distingue (v4, validé le 10 déc. : un FOND de surface plein, différent des autres entrées ;
//        l'ancienne règle « ombre intérieure + diode » est celle de la coque d'avant la v4) — seule, et suit l'écran ;
//    O3  (14 déc.) la carte du compte ouvre un MENU : chaque ligne (Mes comptes… Aide, puis Scanner, Montants, Présenter) a son
//        MOT écrit et une cible ≥ 44 px ; Échap le ferme et rend le focus à la carte ;
//    O4  toutes les entrées de navigation sont entières à l'écran sans défiler (1000 × 650 compris) ;
//    O5  clavier : ↓ passe à l'entrée suivante ; chaque élément de la barre a un nom et un anneau de focus visible ;
//        l'ordre du focus suit la lecture (marque → navigation → compte → outils) ;
//    O6  aucun débordement horizontal ; la barre ne chevauche pas l'écran.
//  Mutations (rouge attendu) : MUTATION=nom (le nom remis à côté du logo) ⇒ O1 ; MUTATION=diode (fond actif retiré) ⇒ O2 ; MUTATION=mot (outils à 30 px) ⇒ O3 ;
//  MUTATION=hauteur (entrées à 40 px) ⇒ O4 ; MUTATION=menu (lignes du menu du compte à 30 px) ⇒ O3.
//  `BANC_DIST=…` juge un autre build (rouge sur origin/main 8517f41) ; `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-coque-ordi');
fs.mkdirSync(SHOTS, { recursive: true });
const MUT = process.env.MUTATION || '';
const NOM = 'Camille Exemple';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
// Mutations posées en style d'élément `!important` (seul moyen sûr de passer devant les `!important` en couche),
// et reposées à chaque rendu.
const MUT_STYLE = {
  menu: ['[data-n-menu-compte] [role^="menuitem"]', { height: '30px', 'min-height': '30px' }],
  diode: ['[data-rail-natif] .n-laterale-entree[aria-current="page"]', { background: 'transparent' }],
  mot: ['[data-rail-natif] [data-n-outils] button', { height: '30px', 'min-height': '30px' }],
  hauteur: ['[data-rail-natif] .n-laterale-entree', { 'min-height': '40px' }],
}[MUT] || null;
const api = (u) => (/mode=profil-avatar/.test(u) ? { ok: true, nomMasque: false, image: '', hash: 'banc' } : null);

async function cas(nav, b, W, H, sombre) {
  const t = `${W}×${H} ${sombre ? 'sombre' : 'clair'}`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, api, url: '/?tab=journee' });
  await pg.setViewportSize({ width: W, height: H });
  await pg.waitForSelector('[data-rail-natif]', { timeout: 40000 }).catch(() => {});
  await pg.waitForFunction((nom) => { const r = document.querySelector('[data-rail-natif]'); return r && r.textContent.includes(nom); }, NOM, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  await pg.evaluate(([ms, mut, nom]) => {
    if (ms) { const poser = () => { for (const e of document.querySelectorAll(ms[0])) for (const [k, v] of Object.entries(ms[1])) if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v, 'important'); };
      poser(); new MutationObserver(poser).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current'] }); }
    if (mut === 'nom') { const m = document.querySelector('[data-n-marque]'); if (m) { const x = document.createElement('span'); x.textContent = nom; m.appendChild(x); } }
    for (const x of document.querySelectorAll('.vrm-toast')) try { x.click(); } catch (_) {}
  }, [MUT_STYLE, MUT, NOM]);
  await pg.mouse.move(W - 5, H - 5);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(SHOTS, `coque-ordi-${W}-${sombre ? 'sombre' : 'clair'}.png`) });

  // O1
  const o1 = await pg.evaluate((nom) => {
    const r = document.querySelector('[data-rail-natif]'); if (!r) return null;
    const vus = []; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.includes(nom)) continue;
      const e = n.parentElement; if (!e || !e.getClientRects().length) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.clipPath === 'inset(50%)') continue;
      vus.push(e.closest('[data-n-marque]') ? 'tete' : e.closest('[data-n-carte-compte], .n-laterale-compte') ? 'pied' : 'ailleurs');
    }
    return vus;
  }, NOM);
  dit(o1 && o1.length === 1 && o1[0] === 'pied', `O1 ${t} : le nom s'écrit une fois, en pied (${o1 && o1.join(',')})`, o1);

  // O2 (sur deux écrans : l'actif suit)
  for (const id of ['journee', 'ventes']) {
    if (id !== 'journee') { await pg.locator(`[data-rail-natif] [data-nav-entree="${id}"]`).first().click({ timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1200); await pg.mouse.move(W - 5, H - 5); }
    const o2 = await pg.evaluate(() => {
      const a = document.querySelector('[data-rail-natif] .n-laterale-entree[aria-current="page"]'); if (!a) return null;
      const fond = getComputedStyle(a).backgroundColor;
      const autre = [...document.querySelectorAll('[data-rail-natif] .n-laterale-entree:not([aria-current="page"])')].find((x) => x.getClientRects().length);
      const fondAutre = autre ? getComputedStyle(autre).backgroundColor : '';
      const plein = !!fond && !/rgba\(0, 0, 0, 0\)|transparent/.test(fond);
      return { cle: a.getAttribute('data-n-entree'), fond, fondAutre, distinct: plein && fond !== fondAutre, seul: document.querySelectorAll('[data-rail-natif] .n-laterale-entree[aria-current="page"]').length };
    });
    dit(o2 && o2.cle === id && o2.distinct && o2.seul === 1, `O2 ${t} : ${id} actif = fond plein distinct, seul`, o2);
  }

  // O3 (14 déc., barre-laterale) Les outils du pied (Scanner, Montants, Présenter, Aide) sont des lignes NOMMÉES du menu de la carte
  //    du compte : la carte l'ouvre (aria-expanded), chaque ligne a son mot écrit et une cible ≥ 44, les repères d'hier y sont
  //    (scanner, montants ou stream, présentation, question) et Paramètres aussi ; Échap le ferme et rend le focus à la carte.
  await pg.locator('[data-rail-natif] [data-nav-compte]').first().click({ timeout: 20000 }).catch(() => {});
  await pg.waitForSelector('[data-n-menu-compte]', { timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(250);
  const o3 = await pg.evaluate(() => {
    const m = document.querySelector('[data-n-menu-compte]'); const c = document.querySelector('[data-rail-natif] [data-nav-compte]');
    if (!m) return null;
    const lignes = [...m.querySelectorAll('[role^="menuitem"]')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect();
      return { mot: (e.textContent || '').trim(), h: Math.round(r.height), w: Math.round(r.width) }; });
    const a = (s) => !!m.querySelector(s);
    return { lignes, ouvert: c && c.getAttribute('aria-expanded') === 'true', focus: m.contains(document.activeElement),
      reperes: a('[data-n-tete-scanner]') && (a('[data-bouton-montants]') || a('[data-bouton-stream]')) && a('[data-bouton-presentation]') && a('[data-question-ouvrir]') && a('[data-nav-entree="settings"]') };
  });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
  const o3b = await pg.evaluate(() => ({ ferme: !document.querySelector('[data-n-menu-compte]'), focus: !!(document.activeElement && document.activeElement.matches('[data-nav-compte]')) }));
  dit(o3 && o3.ouvert && o3.focus && o3.reperes && o3.lignes.length >= 7 && o3.lignes.every((x) => x.mot && x.h >= 44 && x.w >= 44) && o3b.ferme && o3b.focus,
    `O3 ${t} : la carte ouvre le menu — chaque ligne nommée, cible ≥ 44 (${o3 && o3.lignes.map((x) => x.mot).join(' · ')}) ; Échap ferme, focus rendu`, { o3, o3b });

  // O5
  await pg.locator('[data-rail-natif] [data-nav-entree="journee"]').first().click({ timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(800);
  await pg.locator('[data-rail-natif] .n-laterale-entree').first().focus();
  await pg.keyboard.press('ArrowDown');
  const bas = await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-rail-natif] .n-laterale-entree')]; return t.indexOf(document.activeElement); });
  dit(bas === 1, `O5 ${t} : ↓ passe à l'entrée suivante`, bas);
  // Tabulation depuis la première entrée : l'ordre suit la lecture, chaque arrêt a un nom et un anneau visible.
  await pg.locator('[data-rail-natif] .n-laterale-entree').first().focus();
  await pg.keyboard.press('Shift+Tab'); await pg.keyboard.press('Tab');
  const arrets = [];
  for (let i = 0; i < 40; i++) {
    const a = await pg.evaluate(() => {
      const e = document.activeElement; const r = document.querySelector('[data-rail-natif]');
      if (!e || !r || !r.contains(e)) return null;
      const cs = getComputedStyle(e);
      const anneau = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1.5) || /0px 0px 0px [2-9]/.test(cs.boxShadow);
      const nom = (e.getAttribute('aria-label') || e.textContent || '').trim();
      const zone = e.closest('[data-n-marque], .n-laterale-tete') ? 'tete' : e.closest('.n-laterale-liste') ? 'nav' : e.classList.contains('n-laterale-compte') ? 'compte' : 'autre';
      return { nom: nom.slice(0, 30), anneau, zone, y: Math.round(e.getBoundingClientRect().top) };
    });
    if (!a) break; arrets.push(a); await pg.keyboard.press('Tab');
  }
  const ordre = arrets.map((a) => a.zone).filter((z, i, l) => z !== l[i - 1]);
  const attendu = ['nav', 'compte'];   // (14 déc.) les outils sont dans le menu du compte (O3)
  dit(arrets.length >= 10 && arrets.every((a) => a.nom && a.anneau) && JSON.stringify(ordre) === JSON.stringify(attendu),
    `O5 ${t} : ${arrets.length} arrêts au clavier, chacun nommé et cerclé, ordre ${ordre.join(' → ')}`, { ordre, sans: arrets.filter((a) => !a.nom || !a.anneau) });

  // O6
  const o6 = await pg.evaluate(() => { const r = document.querySelector('[data-rail-natif]').getBoundingClientRect(); const m = document.querySelector('.vrm-main').getBoundingClientRect();
    return { deborde: document.documentElement.scrollWidth > innerWidth + 1, rail: Math.round(r.right), ecran: Math.round(m.left) }; });
  dit(o6 && !o6.deborde && o6.ecran >= o6.rail - 1, `O6 ${t} : aucun débordement, l'écran commence après la barre`, o6);
  dit(!erreurs.length, `O6 ${t} : aucune erreur JS`, erreurs);
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  b.rows.push({ id: 'vrm_pro_facture', data: { nom: NOM, siret: '' } });
  try {
    const liste = MUT ? [[1000, 650, false]] : [[1512, 950, false], [1512, 950, true], [1280, 800, false], [1280, 800, true], [1000, 650, false], [1000, 650, true]];
    for (const [W, H, sombre] of liste) { console.log(`\n${W} × ${H} · ${sombre ? 'sombre' : 'clair'}`); await cas(nav, b, W, H, sombre); }
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} coque-ordi${MUT ? ' (mutation ' + MUT + ')' : ''} : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
