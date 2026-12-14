// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA v4 À L'ORDINATEUR ET SUR L'iPAD » (10 déc.) — Julien : « Est-ce que tu as aussi mis le design sur l'ordi ? Fais tout
//  parfaitement s'il te plaît. »
//
//  La v4 (sobre, sombre par défaut) n'était posée qu'au téléphone (`max-width: 759px`) : à 1512 et 1024, l'app gardait l'ardoise
//  bleutée d'avant (#22262B / #2E3339 / #383E45, filets #474E56, plein ardoise #C9D6E3), des cartes cerclées, des contrôles de
//  32–40 px, cinq tailles de titre (26 à 30) et « Aujourd'h / ui » coupé sur deux lignes à 1024.
//
//    node scripts/bancs/v4-ordinateur.cjs      (BANC_DIST=<dist> · SHOTS=<dossier> · ECRANS=journee,… · VUES=1512-sombre,… · CSS_ESSAI=<feuille>)
//
//  Vrai `dist/`, base INVENTÉE (la démo v4 `_base-demo-v4.cjs` pour Aujourd'hui, Ventes, Achats, Argent, Colis ; la base de volume
//  de design-passe pour les autres) ; garde réseau : rien ne sort. Vues : 1512 × 945 et 1024 × 768 (iPad à l'horizontale), sombre et
//  clair. Écrans : Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages, Colis, Stock, eBay, Leboncoin, Vestiaire, Favoris,
//  Paramètres, Menu. On juge des ATTRIBUTS calculés et la géométrie, jamais un libellé :
//    O1 · aucun débordement de côté (la page, l'écran : scrollWidth ≤ largeur, hors ce qui défile de côté exprès) ;
//    O2 · aucun marqueur de l'ancien dessin : aucune surface visible (≥ 1 500 px²) peinte d'une ardoise d'avant (#22262B, #2E3339,
//         #383E45, #3B4148) ni du plein ardoise #C9D6E3, aucun filet #474E56 ; la nuit, aucune grande surface BLEUTÉE (B − R ≥ 6) ;
//         le jour, ni la coque blanche ni les cartes #F3F3F3 d'avant ;
//    O3 · 44 px : chaque contrôle de la coque et des écrans (entrées de la barre latérale, « Nouveau », réduire, outils du pied,
//         ronds de la tête, boutons d'outils, pilules, capsules, cases, tuiles du Menu, le plein) fait 44 × 44 au moins ;
//    O4 · le grand titre de l'écran : 34/700, sur UNE ligne, jamais coupé (scrollWidth ≤ clientWidth) ;
//    O5 · aucune carte cerclée (groupes, cartes, tuiles du Menu : aucun bord visible) — v4 « aucune bordure » ;
//    O6 · aucune erreur de page ;
//    O7 · le téléphone ne paie rien : à 390 la feuille src/natif/v4-ordinateur.css n'est jamais demandée, à 1512 une fois.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';   // les photos inventées de la maquette v4
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
// [nom, ?tab=, base]
const ECRANS = [
  ['journee', 'journee', 'demo'], ['annonces', 'annonces', 'volume'], ['ventes', 'ventes', 'demo'], ['achats', 'achats', 'demo'],
  ['argent', 'compta', 'demo'], ['messages', 'messages', 'volume'], ['colis', 'cat_bord', 'demo'], ['stock', 'garage', 'volume'],
  ['ebay', 'plat_ebay', 'volume'], ['leboncoin', 'plat_leboncoin', 'volume'], ['vestiaire', 'plat_vestiaire', 'volume'],
  ['favoris', 'favoris', 'volume'], ['reglages', 'settings', 'volume'], ['menu', 'menu', 'volume'],
];
const VOULUS = String(process.env.ECRANS || '').split(',').filter(Boolean);
const VUES = String(process.env.VUES || '1512-sombre,1512-clair,1024-sombre,1024-clair').split(',').filter(Boolean);

function juger({ sombre }) {
  const out = { deborde: [], ancien: [], cibles: [], titre: [], cercle: [] };
  const vis = (el) => { if (!el || !el.isConnected) return false; if (el.closest('[hidden],[inert],[data-ecran-cache],.vrm-sr-only,.sr-only,.n-feuille,[role="dialog"]')) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const nom = (el) => { const c = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    return `${el.tagName.toLowerCase()}${c ? '.' + c : ''} « ${(el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 22)} »`; };
  const rgba = (s) => { const t = String(s || ''); const c = t.match(/color\(srgb ([^)]+)\)/); if (c) { const p = c[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    const m = t.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const egal = (c, [r, g, b], tol = 1) => c && c.a > 0.5 && Math.abs(c.r - r) <= tol && Math.abs(c.g - g) <= tol && Math.abs(c.b - b) <= tol;
  const defileCote = (el) => { for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX) && q.scrollWidth > q.clientWidth + 1) return true; } return false; };

  // O1 · débordement de côté
  const se = document.scrollingElement;
  if (se.scrollWidth > innerWidth + 1) out.deborde.push(`la page ${se.scrollWidth} > ${innerWidth}`);
  const main = document.querySelector('.vrm-main');
  if (main) for (const el of main.querySelectorAll('*')) {
    if (out.deborde.length > 8) break;
    if (!vis(el)) continue; const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 && r.width > 8 && !defileCote(el)) out.deborde.push(`${nom(el)} dépasse de ${Math.round(r.right - innerWidth)} px`);
  }
  // O2 · l'ancien dessin
  const ARDOISES = [[34, 38, 43], [46, 51, 57], [56, 62, 69], [59, 65, 72], [201, 214, 227]];
  const shell = document.querySelector('.vrm-app-shell');
  if (!sombre && shell && egal(rgba(getComputedStyle(shell).backgroundColor), [255, 255, 255], 0)) out.ancien.push('la coque blanche d’avant (v4 : #F2F2F4)');
  for (const el of document.querySelectorAll('body *')) {
    if (out.ancien.length > 10) break;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    const b = rgba(cs.backgroundColor);
    if (r.width * r.height >= 1500 && b && b.a > 0.5) {
      if (ARDOISES.some((a) => egal(b, a))) out.ancien.push(`${nom(el)} sur l’ardoise ${cs.backgroundColor}`);
      else if (sombre && b.b - b.r >= 6 && (b.r + b.g + b.b) / 3 < 140 && r.width * r.height >= 6000) out.ancien.push(`${nom(el)} bleuté ${cs.backgroundColor}`);
      else if (!sombre && egal(b, [243, 243, 243], 0) && r.width * r.height >= 6000) out.ancien.push(`${nom(el)} carte grise d’avant ${cs.backgroundColor}`);
    }
    for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && egal(rgba(cs['border' + k + 'Color']), [71, 78, 86])) { out.ancien.push(`${nom(el)} filet #474E56`); break; }
  }
  // O3 · 44 × 44
  const SEL = ['.n-laterale-entree', '.n-laterale-plus', '.n-laterale-reduire', '.n-laterale-outils > button', '.n-tb-rond', '.n-tt-bouton', '.n-v3-pilule', '.n-v3-capsule-choix',
    '.n-v3-compteur', '.n-segmente-choix', '.vrm-seg-btn', '.sb-rond', '.n-tuile-menu', '.n-bouton[data-n-variante="plein"]'].join(',');
  for (const el of document.querySelectorAll(SEL)) {
    if (out.cibles.length > 12) break;
    if (!vis(el)) continue; const r = el.getBoundingClientRect();
    const a = getComputedStyle(el, '::after'); let h = r.height, l = r.width;
    if (a && a.position === 'absolute' && a.content !== 'none' && a.content !== 'normal') { const v = (x) => (x === 'auto' ? 0 : -Math.min(0, parseFloat(x) || 0)); h += v(a.top) + v(a.bottom); l += v(a.left) + v(a.right); }
    if (h < 43.5 || l < 43.5) out.cibles.push(`${nom(el)} ${Math.round(l)}×${Math.round(h)}`);
  }
  // O4 · le grand titre
  const h1s = [...document.querySelectorAll('.vrm-main h1')].filter((h) => vis(h) && h.getBoundingClientRect().width > 20 && h.textContent.trim());
  for (const h of h1s.slice(0, 1)) {
    const cs = getComputedStyle(h); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    if (Math.abs(parseFloat(cs.fontSize) - 34) > 0.5 || Number(cs.fontWeight) !== 700) out.titre.push(`${nom(h)} ${cs.fontSize}/${cs.fontWeight} (v4 34/700)`);
    if (h.getBoundingClientRect().height > lh * 1.5) out.titre.push(`${nom(h)} sur ${Math.round(h.getBoundingClientRect().height / lh)} lignes`);
    if (h.scrollWidth > h.clientWidth + 1) out.titre.push(`${nom(h)} coupé (${h.scrollWidth} > ${h.clientWidth})`);
  }
  // O5 · aucune carte cerclée
  for (const el of document.querySelectorAll('.vrm-main :is(.n-groupe-carte, .n-une, .n-carte-corps, .n-tuile-menu, .n-actions-rondes)')) {
    if (out.cercle.length > 8) break;
    if (!vis(el)) continue; const cs = getComputedStyle(el);
    if (['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(cs['border' + k + 'Width']) > 0 && (rgba(cs['border' + k + 'Color']) || { a: 0 }).a > 0.05)) out.cercle.push(`${nom(el)} bord ${cs.borderTopColor}`);
  }
  return out;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const defauts = []; let juges = 0;
  const dire = (ok, l) => console.log(`${ok ? '✅' : '❌'} ${l}`);
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws), H = W >= 1400 ? 945 : 768, sombre = theme !== 'clair';
      for (const [nom, tab, base] of ECRANS) {
        if (VOULUS.length && !VOULUS.includes(nom)) continue;
        const o = await P.ouvrir(nav, { W, sombre, b: base === 'demo' ? fabriquerDemo() : P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1,
          contexte: { viewport: { width: W, height: H } }, ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        // La démo : l'app a déjà tourné (Ventes ouvert une fois publie le reçu et le bénéfice que les autres écrans lisent).
        if (base === 'demo') { await o.pg.goto(`http://localhost:${P.PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); }
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg);
        // CSS_ESSAI=<fichier> : une feuille posée par-dessus le build (essayer une règle sans reconstruire ; jamais en CI).
        if (process.env.CSS_ESSAI) await o.pg.addStyleTag({ content: fs.readFileSync(process.env.CSS_ESSAI, 'utf8') });
        await o.pg.waitForTimeout(4000);   // les blocs « fond » d'Aujourd'hui arrivent après la première lecture
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-${vue}.png`) }).catch(() => {}); }
        const r = await o.pg.evaluate(juger, { sombre });
        juges++;
        const lignes = [
          ['O1 aucun débordement de côté', r.deborde], ['O2 aucun marqueur de l’ancien dessin', r.ancien], ['O3 contrôles de 44 × 44', r.cibles],
          ['O4 le grand titre 34/700 sur une ligne', r.titre], ['O5 aucune carte cerclée', r.cercle], ['O6 aucune erreur de page', o.erreurs.slice(0, 2)],
        ];
        for (const [quoi, l] of lignes) {
          const u = [...new Set(l)];
          dire(!u.length, `${nom} · ${vue} · ${quoi}${u.length ? ' — ' + u.slice(0, 4).join(' ; ') + (u.length > 4 ? ` (+${u.length - 4})` : '') : ''}`);
          if (u.length) defauts.push({ nom, vue, quoi, n: u.length });
        }
        await o.ctx.close().catch(() => {});
      }
    }
    // O7 · le téléphone ne paie rien : à 390 la feuille de l'ordinateur n'est jamais demandée ; à 1512, elle l'est (une fois).
    if (process.env.TELEPHONE !== '0') for (const W of [390, 1512]) {
      const o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: { vrm_design_v2: '1' } });
      const vus = []; o.pg.on('request', (q) => { if (/v4-ordinateur/.test(q.url())) vus.push(q.url()); });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
      const ok = W < 760 ? vus.length === 0 : vus.length === 1;
      dire(ok, `${W} · O7 la feuille de l’ordinateur ${W < 760 ? 'jamais téléchargée au téléphone' : 'téléchargée une fois'} (${vus.length})`);
      if (!ok) defauts.push({ nom: 'telephone', vue: String(W), quoi: 'O7' });
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${defauts.length ? '❌' : '✅'} v4 à l’ordinateur : ${juges} écrans jugés, ${defauts.length} défaut(s)`);
  process.exit(defauts.length || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
