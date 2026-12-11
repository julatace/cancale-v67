require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE TÉLÉPHONE, MOINS DE TEXTE (7 déc., Julien : « ok bien mais pour le téléphone trop de texte »).
//  L'app RENDUE à 390 px au doigt (base INVENTÉE de design-passe.cjs, sombre = le défaut, Clair au choix), chaque écran
//  de la barre : Aujourd'hui, Annonces, Ventes, Achats, Colis, Argent, Messages, Stock, Réglages. On mesure DANS la page
//  (le texte qu'on VOIT : un texte replié sous « Pourquoi ? », un `<details>` fermé, `aria-hidden`, `inert`, lu seulement
//  par le lecteur d'écran ne compte pas) :
//    M  MOTS     — les mots visibles de la colonne principale ≤ le plafond de l'écran (`PLAFONDS_MOTS`, posé APRÈS le
//                  chantier : il ne fait que descendre) ;
//    L  LONGS    — aucun bloc de plus de 8 mots (CLAUDE.md §7 : « une phrase visible par bloc, ≤ 8 mots ») ;
//    R  RETOUR   — aucun libellé sur plus de 2 lignes (lignes RENDUES du nœud texte, par Range) ;
//    D  RÉPÉTÉ   — aucune même phrase DE L'INTERFACE (un texte de src/i18n/langues/fr, ≥ 2 mots — jamais un titre d'article ni un
//                  message, qui sont des données) écrite sur 3 rangées ou plus : elle va UNE fois dans l'en-tête.
//  `INVENTAIRE=1` imprime chaque écran (mots, blocs longs, retours, répétitions) ; `ECRANS=journee,ventes` ;
//  `DETAIL=1` imprime chaque texte vu avec son nombre de mots (pour savoir quoi couper) ;
//  `THEMES=sombre,clair` ; `SHOTS=<dossier>` (captures pleine page à REGARDER) ; `BANC_DIST=<dist d'avant>` (rouge attendu) ;
//  `MUTATION=long` pose une phrase de 12 mots dans la page (rouge attendu sur L et R). Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = {
  journee: '/?tab=journee', annonces: '/?tab=cat_annonces', ventes: '/?tab=ventes', achats: '/?tab=achats', colis: '/?tab=cat_bord',
  argent: '/?tab=compta', messages: '/?tab=messages', stock: '/?tab=garage', reglages: '/?tab=settings',
};
// Les mots VUS à 390 px après le chantier (sombre), arrondis au-dessus : ils ne font que descendre.
const PLAFONDS_MOTS = require('./_telephone-mots-plafonds.cjs');
const VOULUS = liste('ECRANS', Object.keys(ECRANS).join(','));
const THEMES = liste('THEMES', 'sombre');
const MUT = process.env.MUTATION || '';
// Les phrases de l'interface (les valeurs françaises sans variable, d'au moins deux mots) : seules elles comptent pour D.
const PHRASES_UI = (() => { const d = path.join(__dirname, '..', '..', 'src', 'i18n', 'langues'); const out = new Set();
  const lire = (f) => { for (const m of fs.readFileSync(f, 'utf8').matchAll(/:\s*"((?:[^"\\]|\\.)*)"/g)) { const v = m[1].replace(/\\"/g, '"').trim(); if (!/[{}]/.test(v) && v.split(/\s+/).length >= 2) out.add(v); } };
  for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (/^fr.*\.js$/.test(f)) lire(p); else if (f === 'fr') for (const g of fs.readdirSync(p)) lire(path.join(p, g)); }
  return [...out]; })();
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? ' — ' + String(d).slice(0, 700) : '')); } };

function mesure(phrasesUi) {
  const ui = new Set(phrasesUi || []);
  const vu = (el) => {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05 || parseFloat(cs.fontSize) < 1) return false;
    if (/inset\(50%\)|rect\(0/.test(cs.clipPath + ' ' + cs.clip)) return false;
    if (el.closest('details:not([open]) > :not(summary), [aria-hidden="true"], [hidden], [inert], .n-lu-seul, .vrm-sr-seul, .sr-only, .visually-hidden, input, textarea, select, option, .n-galerie, .n-pops, svg')) return false;
    return true;
  };
  const motsDe = (t) => t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  let mots = 0; const longs = [], retours = [], textes = new Map(), blocs = [];
  const racine = document.querySelector('.vrm-main'); if (!racine) return { mots: -1, longs, retours, repetes: [] };
  for (const el of racine.querySelectorAll('*')) {
    const noeuds = [...el.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim());
    if (!noeuds.length || !vu(el)) continue;
    const t = noeuds.map((c) => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
    const n = motsDe(t); mots += n; if (n) blocs.push(n + '| ' + t.slice(0, 120));
    if (n > 8) longs.push(t.slice(0, 80));
    // Les lignes RENDUES : les sommets distincts des boîtes de chaque nœud texte.
    const tops = new Set();
    for (const c of noeuds) { const rg = document.createRange(); rg.selectNodeContents(c); for (const b of rg.getClientRects()) if (b.width > 1) tops.add(Math.round(b.top)); }
    if (tops.size > 2) retours.push(`${tops.size}× ${t.slice(0, 60)}`);
    if (n >= 2 && ui.has(t)) textes.set(t, (textes.get(t) || 0) + 1);
  }
  const repetes = [...textes].filter(([, k]) => k >= 3).map(([t, k]) => `${k}× ${t.slice(0, 60)}`);
  return { mots, longs: [...new Set(longs)], retours: [...new Set(retours)], repetes, blocs };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const inv = {};
  // L'apparence vit dans la ligne `main` (synchronisée) : posée dans la base, comme un choix de Julien dans Réglages → Apparence.
  const bases = Object.fromEntries(THEMES.map((t) => { const b = base(); b.main[0].data.vrm_apparence = t === 'sombre' ? 'sombre' : 'clair'; return [t, b]; }));
  try {
    for (const theme of THEMES) for (const e of VOULUS) {
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 390, sombre: theme === 'sombre', b: bases[theme], url: ECRANS[e], ls: { vrm_apparence: JSON.stringify(theme === 'sombre' ? 'sombre' : 'clair') } });
      try {
        await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
        // (8 déc.) Machine chargée (charge 30) : 6 s fixes ne suffisaient pas, Ventes était mesurée sur « Aucun colis à envoyer » (5 mots,
        // faux vert). On attend que la base servie se taise, PUIS les 6 s d'avant (§6.5 : jamais un délai seul pour un état).
        await pg.waitForLoadState('networkidle', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(6000);
        if (MUT === 'long') await pg.evaluate(() => { const d = document.createElement('div'); d.textContent = 'Cette phrase de mutation est bien trop longue pour un téléphone et doit rougir le banc'; d.style.width = '120px'; document.querySelector('.vrm-main').appendChild(d); });
        const m = await pg.evaluate(mesure, PHRASES_UI); const cle = `${e}@${theme}`; inv[cle] = { mots: m.mots, longs: m.longs.length, retours: m.retours.length, repetes: m.repetes.length };
        if (process.env.DETAIL) console.log('DETAIL ' + cle + '\n    ' + m.blocs.join('\n    '));
        const plafond = PLAFONDS_MOTS[e];
        dit(m.mots > 0, `${cle} : l'écran est rendu (${m.mots} mots)`);
        if (plafond != null) dit(m.mots <= plafond, `M ${cle} : ${m.mots} mots visibles (plafond ${plafond})`);
        dit(m.longs.length === 0, `L ${cle} : aucun bloc de plus de 8 mots`, m.longs.slice(0, 10).join(' ¦ '));
        dit(m.retours.length === 0, `R ${cle} : aucun libellé sur plus de 2 lignes`, m.retours.slice(0, 10).join(' ¦ '));
        dit(m.repetes.length === 0, `D ${cle} : aucune phrase répétée sur 3 rangées`, m.repetes.slice(0, 8).join(' ¦ '));
        if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); const h = await pg.evaluate(() => { let m = document.documentElement.scrollHeight; for (const el of document.querySelectorAll('.vrm-main, .vrm-main *')) { if (el.scrollHeight > el.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(el).overflowY)) m = Math.max(m, el.scrollHeight + 200); } return Math.min(m, 7000); });
          await pg.setViewportSize({ width: 390, height: Math.max(844, h) }); await pg.waitForTimeout(800);
          await pg.screenshot({ path: path.join(process.env.SHOTS, `${e}-390-${theme}.png`) }); await pg.setViewportSize({ width: 390, height: 844 }); }
        if (erreurs.length) console.log('     erreurs : ' + erreurs.join(' | ').slice(0, 200));
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  if (process.env.INVENTAIRE) console.log('INVENTAIRE ' + JSON.stringify(inv));
  console.log(`\n${ko ? '❌' : '✅'} telephone-moins-texte : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
