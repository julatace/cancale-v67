// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE BOUTON, CHAQUE ÉCRAN, IMMOBILE » (28 déc., lot v18-visuel)
//
//  Julien, 28 déc. : « il y a énormément de bugs visuels sur les boutons. Ça prend du temps à charger. C'est pas fluide,
//  c'est pas beau. » Le dossier du 28 déc. : « sobre, noir, carré, encadré, teal. Rien ne bouge au chargement. »
//
//  `chargement-stable.cjs` juge les boutons de la TÊTE, les pilules et le plein de 6 onglets ; `ecran-immobile.cjs` 8 écrans ;
//  `boutons-parfaits.cjs` les états d'une quinzaine d'écrans UNE FOIS chargés. Ici : CHAQUE écran monté par `tab===` de
//  l'app (la liste ECRANS ci-dessous, comptée sur src/App.jsx), à 390 tactile et 1512, clair et sombre, chaque réponse de la
//  base tenue BANC_LENT ms (250 par défaut) pour que les données ARRIVENT après la première image. Dans la page, de la
//  première image à DUREE ms (9 s), sans aucun geste :
//    S1 · CLS : somme des `layout-shift` (hors geste) ≤ SEUIL_CLS (0,02 par défaut) ;
//    S2 · CHAQUE touchable du contenu (button, a[href], [role=button|tab|switch], summary — hors feuille, toast, île) garde
//         SA boîte (x, y, largeur, hauteur à 1 px près) de sa première image à la fin, la page pas défilée ;
//    S3 · plus aucune animation INFINIE en cours sur un élément visible une fois l'écran prêt (une roue qui ne s'arrête
//         jamais, un squelette qui clignote encore, une pulsation posée au chargement) ;
//    S4 · au doigt (390), aucun touchable visible du contenu sous 44 × 44 px de zone (§7) ;
//    S5 · aucune erreur JS, aucun écran tombé sur le garde-fou ;
//    S6 · une icône d'un touchable n'est pas déformée (échelle x ≠ y : un rond dessiné en ovale) ;
//    S7 · aucun des trois gris interdits (#2E3339, #22262B, #383E45) n'est peint (fond, texte, contour) à l'écran prêt.
//  Jugé par la géométrie, les attributs et `document.getAnimations()`, jamais par un libellé. Base INVENTÉE (design-passe
//  + `ecrans-verre-2.baseFiches()`), garde réseau : rien ne sort.
//
//    node scripts/bancs/boutons-stables-partout.cjs
//    BANC_DIST=<dist> · FROID=1 (ouvert à froid) · ECRANS=journee,ventes · LARGEURS=390 · THEMES=sombre · SHOTS=<dossier> (captures « tôt » et « prêt »)
//    SORTIE_JSON=<fichier> · MUTATION=saut|roue|petit|ovale|couleur (un défaut posé exprès dans la page : le banc doit rougir)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.BANC_LENT) process.env.BANC_LENT = '250';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const CSS_SOURCE = (process.env.CSS_SOURCE || '').split(',').filter(Boolean).map((f) => fs.readFileSync(path.join(__dirname, '..', '..', 'src', f), 'utf8')).join('\n');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');

const ESSAIS = Number(process.env.ESSAIS || 5);   // un onglet tué par une machine saturée (mémoire) est rejoué, jamais compté vert
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
// Les écrans montés par `tab===` (src/App.jsx, 28 déc. : 40 identifiants ; `sales`, `cat_msg`, `cat_bord`, `serveur`,
// `administration` et `ia` sont des alias ou des écrans réservés au propriétaire, rendus ailleurs ou derrière un rôle).
const TOUS = ['journee', 'annonces', 'ventes', 'achats', 'dashboard', 'compta', 'comptabilite', 'messages', 'garage', 'settings',
  'semaine', 'emails', 'parrainage', 'litiges', 'ebay', 'ebay_annonces', 'communaute', 'vintedaccounts', 'vinted_annonces',
  'trancher', 'stockvinted', 'premierspas', 'organisation', 'messites', 'menu', 'masques', 'leboncoin', 'inventory', 'extension',
  'etiquetage', 'connexions', 'catalog', 'automatisations', 'adistance'];
const ECRANS = liste('ECRANS', TOUS.join(','));
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const DUREE = Number(process.env.DUREE || 9000);
const SEUIL_CLS = Number(process.env.SEUIL_CLS || 0.02);
const SHOTS = process.env.SHOTS || '';
const MUT = process.env.MUTATION || '';
const FROID = process.env.FROID === '1';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ── La sonde, posée AVANT le premier script de l'app ─────────────────────────
function sonde(mut) {
  const t0 = performance.now();
  const S = window.__bsp = { cls: 0, shifts: [], geste: false, boites: {}, bouge: [], nBouge: 0, nPlaces: 0, defile: false };
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(ev, () => { S.geste = true; }, true);
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue; S.cls += e.value;
        if (S.shifts.length < 6) S.shifts.push(Math.round(e.startTime) + 'ms ' + e.value.toFixed(4) + ' ' + (e.sources || []).slice(0, 2).map((s) => { const n = s.node; return n && n.nodeType === 1 ? n.tagName.toLowerCase() + '.' + String(n.className || '').split(' ')[0] : '#texte'; }).join(','));
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (_) {}
  const SEL = 'button, a[href], [role="button"], [role="tab"], [role="switch"], summary';
  // (la COPIE d'écran, inerte, est MONTRÉE : ses boutons comptent — une copie qui ne les pose pas où l'écran vrai les pose saute)
  const HORS = '.n-feuille, [role="dialog"], [aria-modal="true"], .vrm-toast, .vrm-toasts, .n-toast, .n-ile, [hidden], .vrm-attente-cache, .n-onglets, .n-laterale, .vrm-mobile-nav';
  const scrolls = () => { let s = Math.round(scrollY); for (const e of document.querySelectorAll('.vrm-main, #vrm-contenu, .n-page')) s += Math.round(e.scrollTop || 0); return s; };
  let scroll0 = null;
  const cle = (e) => {
    const a = [...e.attributes].filter((x) => (x.name.startsWith('data-') || x.name === 'aria-label' || x.name === 'href') && !/^data-banc|-n$|valeur|compte|montant|chiffre|nombre|count|vu$|^data-v$|actif|pret|attente|occupe|etat|charge/.test(x.name)).map((x) => x.name + '=' + String(x.value).replace(/\d+/g, '#').slice(0, 40)).sort().join(' ');
    return e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal == null ? e.className : '').split(/\s+/).filter(Boolean).slice(0, 2).join('.') + '|' + a;
  };
  let mutFaite = false;
  const tour = () => {
    const t = Math.round(performance.now() - t0);
    try {
      const main = document.querySelector('.vrm-main') || document.getElementById('vrm-contenu');
      const dem = document.getElementById('vrm-demarrage');
      const demVu = dem && dem.isConnected && getComputedStyle(dem).display !== 'none' && parseFloat(getComputedStyle(dem).opacity) > 0.05;
      if (main && !demVu) {
        const sc = scrolls(); if (scroll0 == null) scroll0 = sc; else if (Math.abs(sc - scroll0) > 1) S.defile = true;
        // Mutation « saut » : à 2,5 s, un bloc de 60 px naît en tête du contenu (tout ce qui est dessous descend).
        if (mut === 'saut' && !mutFaite && t > 2500) { const d = document.createElement('div'); d.style.height = '60px'; (main.querySelector('section, .n-groupe, ul') || main).prepend(d); mutFaite = true; }
        if (!S.geste && !S.defile) {
          const rang = {};
          for (const e of main.querySelectorAll(SEL)) {
            if (e.closest(HORS)) continue;
            if (e.parentElement && e.parentElement.closest(SEL) && !e.matches('summary')) continue;
            const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue;
            if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
            const base = cle(e); const k = base + '#' + (rang[base] = (rang[base] || 0) + 1);
            const b = [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
            const avant = S.boites[k];
            if (!avant) { S.boites[k] = { b, t, txt: (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30) }; S.nPlaces++; continue; }
            const d = Math.max(...b.map((v, i) => Math.abs(v - avant.b[i])));
            if (d > 1) { S.nBouge++; if (S.bouge.length < 8) S.bouge.push(`${t} ms ${k.split('|')[0]} « ${avant.txt} » [${avant.b}]→[${b}] (vue à ${avant.t} ms)`); avant.b = b; avant.t = t; }
          }
        }
      }
    } catch (_) {}
    if (t < 30000) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

// ── Une fois l'écran prêt : animations infinies et cibles ───────────────────
function apres({ tel, mut }) {
  const HORS = '.n-feuille, [role="dialog"], [aria-modal="true"], .vrm-toast, .vrm-toasts, .n-toast, .n-ile, [hidden], [inert], [aria-hidden="true"]';
  const main = document.querySelector('.vrm-main') || document.getElementById('vrm-contenu') || document.body;
  if (mut === 'roue') { const s = document.createElement('span'); s.style.cssText = 'display:inline-block;width:16px;height:16px;border:2px solid currentColor;border-radius:50%'; (main.querySelector('section, .n-groupe') || main).prepend(s); s.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 800, iterations: Infinity }); }
  if (mut === 'petit') { const b = [...main.querySelectorAll('button')].find((x) => x.getClientRects().length && !x.closest(HORS)); if (b) for (const k of ['width', 'height', 'min-width', 'min-height', 'max-width', 'max-height']) b.style.setProperty(k, '30px', 'important'); }
  const nom = (e) => e.tagName.toLowerCase() + '.' + String(typeof e.className === 'string' ? e.className : '').split(/\s+/).filter(Boolean).slice(0, 2).join('.');
  const vis = (e) => { if (!e.isConnected || e.closest(HORS)) return false; if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const r = e.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const infinies = [];
  for (const a of document.getAnimations()) {
    if (a.playState !== 'running') continue;
    const tm = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
    if (tm.iterations !== Infinity) continue;
    const cible = a.effect && a.effect.target; if (!cible || cible.nodeType !== 1 || !vis(cible)) continue;
    if (!main.contains(cible) && !cible.closest('.n-barre-titre')) continue;
    const k = nom(cible) + ' ' + (a.animationName || 'js');
    if (!infinies.includes(k)) infinies.push(k);
  }
  const petits = [];
  if (tel) {
    for (const e of main.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="switch"], summary')) {
      if (!vis(e) || (e.parentElement && e.parentElement.closest('button, a[href], [role="button"]'))) continue;
      if (e.matches('a[href]') && getComputedStyle(e).display === 'inline') continue;   // un lien dans une phrase (WCAG 2.5.8 l'excepte)
      const r = e.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) { const k = `${nom(e)} « ${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 24)} » ${Math.round(r.width)}×${Math.round(r.height)}`; if (!petits.includes(k)) petits.push(k); }
    }
  }
  // S6 · une icône d'un touchable garde les proportions de son dessin (le « ? » de la tête rendu en ovale, 28 déc.).
  if (mut === 'ovale') { const s = [...main.querySelectorAll('button svg[viewBox]')].find((x) => vis(x) && !x.closest(HORS)); if (s) { const r = s.getBoundingClientRect(); s.style.setProperty('width', (r.width * 0.7) + 'px', 'important'); s.setAttribute('preserveAspectRatio', 'none'); } }
  const ovales = [];
  const barre = document.querySelector('.n-barre-titre');
  for (const s of [...main.querySelectorAll('svg[viewBox]'), ...(barre && !main.contains(barre) ? barre.querySelectorAll('svg[viewBox]') : [])]) {
    const t = s.closest('button, a[href], [role="button"], [role="tab"]'); if (!t || !vis(s)) continue;
    // La matrice écran du dessin (viewBox, preserveAspectRatio et transformations CSS comprises) : une échelle en x
    // différente de celle en y, c'est un rond dessiné en ovale.
    const r = s.getBoundingClientRect(); if (r.width < 6 || r.height < 6) continue;
    const m = s.getScreenCTM && s.getScreenCTM(); if (!m) continue;
    const sx = Math.hypot(m.a, m.b), sy = Math.hypot(m.c, m.d); if (!(sx > 0 && sy > 0)) continue;
    if (Math.abs(sx / sy - 1) > 0.06) { const k = `${nom(t)} svg ${Math.round(r.width)}×${Math.round(r.height)} échelle ${sx.toFixed(2)}×${sy.toFixed(2)}`; if (!ovales.includes(k)) ovales.push(k); }
  }
  // S7 · les trois gris interdits (dossier du 28 déc. : #2E3339, #22262B, #383E45, l'ancien « graphite ») ne sont PEINTS nulle
  //      part à l'écran : ni fond, ni texte, ni contour d'un élément visible.
  if (mut === 'couleur') { const b = [...main.querySelectorAll('button')].find((x) => vis(x)); if (b) b.style.setProperty('background-color', '#2E3339', 'important'); }
  const INTERDITS = { 'rgb(46, 51, 57)': '#2E3339', 'rgb(34, 38, 43)': '#22262B', 'rgb(56, 62, 69)': '#383E45' };
  const gris = [];
  for (const e of [document.body, ...document.body.querySelectorAll('*')]) {
    if (gris.length >= 6) break;
    if (!vis(e) && e !== document.body) continue;
    const cs = getComputedStyle(e);
    for (const [prop, val] of [['fond', cs.backgroundColor], ['texte', (e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) ? cs.color : ''], ['contour', parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' ? cs.borderTopColor : '']]) {
      const c = INTERDITS[String(val).replace(/rgba\((\d+), (\d+), (\d+), 1\)/, 'rgb($1, $2, $3)')];
      if (c) { const k = `${nom(e)} ${prop} ${c}`; if (!gris.includes(k)) gris.push(k); }
    }
  }
  const garde = !!document.querySelector('.vrm-garde-fou, [data-vrm-garde-fou], [data-garde-fou]');
  return { infinies, petits, ovales, gris, garde, s: window.__bsp };
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let nav = await lancer(), n = 0;
  const res = [], lignes = [];
  const base = E.baseFiches();
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const ec of ECRANS) {
      if (!nav.isConnected() || ++n % 12 === 0) { await nav.close().catch(() => {}); nav = await lancer(); }
      const tel = W < 600, nomCas = `${ec} ${W} ${th}`;
      for (let essai = 0; essai < ESSAIS; essai++) {
      let o;
      try {
        // FROID=1 : l'écran ouvert à froid (rien au chaud : le premier passage d'un vendeur) — une seule ouverture de l'app.
        o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: base, url: FROID ? '/icon-192.png' : '/?tab=journee', api: B.apiVolume });
        if (!FROID) await P.pret(o.pg).catch(() => {});
        // La seconde ouverture est jugée (service worker et copies d'écran au chaud : le retour d'un vendeur, le cas courant).
        await o.pg.addInitScript(sonde, MUT);
        // CSS_SOURCE=f1.css,f2.css (machine qui ne peut pas reconstruire) : ces feuilles de src/, telles qu'au disque, reposées
        // par-dessus un build d'avant (leurs couches sont déjà déclarées : même ordre) — dit au rapport.
        if (CSS_SOURCE) await o.pg.addInitScript((css) => { const poser = () => { const st = document.createElement('style'); st.setAttribute('data-banc-css-source', ''); st.textContent = css; document.head.appendChild(st); };
          if (document.head) poser(); else document.addEventListener('DOMContentLoaded', poser, { once: true }); }, CSS_SOURCE);
        await o.pg.goto(new URL('/?tab=' + ec, o.pg.url()).href, { waitUntil: 'commit' });
        await o.pg.waitForTimeout(900);
        if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${ec}-${W}-${th}-tot.png`) }).catch(() => {});
        await o.pg.waitForTimeout(Math.max(0, DUREE - 900));
        const r = await o.pg.evaluate(apres, { tel, mut: MUT });
        if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${ec}-${W}-${th}-pret.png`) }).catch(() => {});
        const s = r.s || { cls: -1, bouge: [], nBouge: 0, nPlaces: 0 };
        const d = [];
        if (!(s.cls >= 0)) d.push('S1 sonde absente');
        else if (s.cls > SEUIL_CLS) d.push(`S1 CLS ${s.cls.toFixed(4)} > ${SEUIL_CLS} (${s.shifts.join(' ; ')})`);
        if (s.nBouge) d.push(`S2 ${s.nBouge} bouton(s) qui bougent seuls : ${s.bouge.join(' ; ')}`);
        if (r.infinies.length) d.push(`S3 animation sans fin à l'écran prêt : ${r.infinies.slice(0, 6).join(' ; ')}`);
        if (r.petits.length) d.push(`S4 ${r.petits.length} cible(s) < 44 px : ${r.petits.slice(0, 6).join(' ; ')}`);
        if (r.ovales.length) d.push(`S6 icône déformée : ${r.ovales.slice(0, 6).join(' ; ')}`);
        if (r.gris.length) d.push(`S7 gris interdit peint : ${r.gris.join(' ; ')}`);
        if (r.garde) d.push('S5 écran tombé sur le garde-fou');
        const errs = o.erreurs.filter((x) => !/ResizeObserver|Failed to fetch|NetworkError|Load failed/.test(x));
        if (errs.length) d.push('S5 erreur JS : ' + errs.slice(0, 2).map((x) => x.slice(0, 140)).join(' / '));
        res.push({ ecran: ec, W, theme: th, cls: s.cls, nPlaces: s.nPlaces, nBouge: s.nBouge, defile: s.defile, defauts: d });
        console.log(`${d.length ? '❌' : '✅'} ${nomCas} · CLS ${s.cls >= 0 ? s.cls.toFixed(4) : '?'} · ${s.nPlaces} touchables suivis${s.defile ? ' (défilé : S2 arrêté)' : ''}${d.length ? '\n    ' + d.join('\n    ') : ''}`);
        for (const x of d) lignes.push(`${nomCas} · ${x}`);
        break;
      } catch (e) {
        // Un onglet tué par la machine (mémoire) est rejoué sur un navigateur neuf, deux fois : jamais compté vert.
        if (essai < ESSAIS - 1 && /crash|closed|Target/i.test(String(e.message || e))) { console.log(`↻ ${nomCas} : ${String(e.message || e).split('\n')[0].slice(0, 80)}`); await nav.close().catch(() => {}); nav = await lancer(); continue; }
        const m = `${nomCas} · ouverture : ${String(e.message || e).slice(0, 160)}`; console.log('❌ ' + m); lignes.push(m);
        res.push({ ecran: ec, W, theme: th, defauts: [m] });
      } finally { if (o) await o.ctx.close().catch(() => {}); }
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  if (process.env.SORTIE_JSON) fs.writeFileSync(process.env.SORTIE_JSON, JSON.stringify(res, null, 1));
  console.log(`\n${res.length} écrans jugés · ${lignes.length} défaut(s)${CSS_SOURCE ? " · CSS_SOURCE=" + process.env.CSS_SOURCE : ""}`);
  if (lignes.length) { process.exitCode = 1; console.log('❌ des boutons bougent, tournent sans fin ou sont trop petits.'); }
  else console.log('✅ Sur chaque écran : rien ne bouge au chargement, aucune roue sans fin, chaque cible au doigt.');
})();
