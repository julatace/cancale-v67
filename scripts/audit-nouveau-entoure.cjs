// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « NOUVEAU » BIEN ENTOURÉ   —   node scripts/audit-nouveau-entoure.cjs [--mutation]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « je voudrais une vraie surbrillance » (colis à retirer) ; « tout ce qui est nouveau depuis la dernière
// connexion doit être beau, clair, bien entouré ; là, c'est dégueulasse ». UNE feuille, src/vu/nouveaute.css (posée par
// MarqueNouveau, src/vu/Nouveaute.jsx), pour toute l'app. Ce que l'audit exige, sur le CSS (lecture seule, aucun navigateur) :
//   N1 la rangée / carte hôte ([data-vrm-nouveau="1"|"fort"]) porte un contour de 2 px DEDANS à l'accent du thème ;
//   N2 un fond teinté de l'accent, léger (≤ 14 %) ;
//   N3 une pastille « Nouveau » : pleine à l'accent, arrondie, texte à la couleur du fond ;
//   N4 une ligne de tableau : le contour par `outline` (une ombre ne se dessine pas sur <tr>) ;
//   N5 ni orange, ni rouge, ni violet dans la feuille ;
//   N6 mouvement réduit : aucune transition ; aucune animation qui boucle sur la marque ;
//   N7 les cartes v3 (Ventes, Annonces) qui repeignent l'hôte gardent le MÊME contour (plus de filet à gauche seul) ;
//   N8 contraste, pour chaque jeu de jetons qui définit l'accent et le fond : pastille ≥ 4,5:1, contour contre la carte ≥ 3:1.
// `--mutation` : rejoue l'audit sur des copies affaiblies (anneau retiré, filet à gauche remis, pastille sans fond, orange) —
// chacune DOIT être rouge. Sur le code d’avant (d4755cac0) : N1, N3, N4, N6 (la diode qui pulse), N7 ×2 rouges.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

function juger(src) {
  const out = [];
  const dit = (ok, m) => out.push([!!ok, m]);
  const css = sansCommentaires(src.nouveaute);
  const regles = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), decl: m[2] }));
  const de = (re) => regles.filter((r) => re.test(r.sel));
  const varDe = (nom) => { const r = regles.find((x) => new RegExp('--' + nom + '\\s*:').test(x.decl)); const m = r && r.decl.match(new RegExp('--' + nom + '\\s*:\\s*([^;]+);')); return m ? m[1].trim() : ''; };
  const hotes = de(/\[data-vrm-nouveau="(1|fort)"\]/).filter((r) => !/^\s*tr\[|\btr\[data-vrm/.test(r.sel));
  const anneau = varDe('vrm-nouveau-anneau'), trait = varDe('vrm-nouveau-trait');
  const hoteAnneau = (r) => /box-shadow\s*:\s*var\(--vrm-nouveau-anneau\)/.test(r.decl) || /box-shadow\s*:\s*inset 0 0 0 2px/.test(r.decl);
  dit(hotes.some((r) => /data-vrm-nouveau="1"/.test(r.sel) && hoteAnneau(r)) && hotes.some((r) => /data-vrm-nouveau="fort"/.test(r.sel) && hoteAnneau(r))
    && /inset\s+0\s+0\s+0\s+2px\s+var\(--vrm-nouveau-trait\)/.test(anneau) && /var\(--n-accent/.test(trait),
    `N1 contour de 2 px dedans à l'accent, sur les deux variantes (anneau « ${anneau} », trait « ${trait} »)`);
  const teinte = varDe('vrm-nouveau-teinte'), pc = Number((teinte.match(/var\(--n-accent[^)]*\)\s*(\d+)%/) || [])[1]);
  dit(hotes.some((r) => /background(-color)?\s*:\s*var\(--vrm-nouveau-teinte/.test(r.decl)) && pc > 0 && pc <= 14, `N2 fond teinté de l'accent, léger (${pc} %)`);
  const pastille = regles.find((r) => /^\.vrm-nouveau$/.test(r.sel));
  dit(pastille && /background\s*:\s*var\(--n-accent/.test(pastille.decl) && /border-radius\s*:\s*999px/.test(pastille.decl) && /(^|;)\s*color\s*:\s*var\(--n-fond/.test(pastille.decl),
    'N3 pastille « Nouveau » pleine à l\'accent, arrondie, texte à la couleur du fond');
  const tr = de(/\btr\[data-vrm-nouveau="(1|fort)"\]/);
  dit(tr.length && tr.every((r) => /outline\s*:\s*2px solid var\(--vrm-nouveau-trait\)/.test(r.decl) && /outline-offset\s*:\s*-2px/.test(r.decl)), 'N4 ligne de tableau : contour de 2 px par outline, dedans');
  const interdit = css.match(/#(?:F97316|FB923C|EA580C|C2410C|FF9500|FF9F0A|F59E0B|D97706|FF3B30|FF453A|DC2626|EF4444|8B5CF6|7C3AED|AF52DE)\b|\b(?:orange|red|purple|violet)\b/i);
  dit(!interdit, 'N5 ni orange, ni rouge, ni violet' + (interdit ? ` (« ${interdit[0]} »)` : ''));
  const reduit = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^@]*\[data-vrm-nouveau\][^}]*transition:\s*none/.test(css);
  const boucle = regles.some((r) => /vrm-nouveau(?!-diode)|data-vrm-nouveau/.test(r.sel) && !/^\.vrm-nav/.test(r.sel) && /animation\s*:\s*(?!none)/.test(r.decl));
  dit(reduit && !boucle, 'N6 mouvement réduit respecté, aucune animation qui boucle sur la marque ou l\'hôte');
  for (const [nom, s] of [['natif/listes-cartes.css', src.listes], ['natif/annonces-v5.css', src.annonces]]) {
    const rs = [...sansCommentaires(s).matchAll(/([^{}]+\[data-vrm-nouveau="(?:1|fort)"\][^{}]*)\{([^{}]*)\}/g)];
    dit(rs.length >= 2 && rs.every((m) => /box-shadow\s*:\s*var\(--vrm-nouveau-anneau/.test(m[2]) && !/inset 3px 0 0/.test(m[2])), `N7 ${nom} : les cartes repeintes gardent le contour (${rs.length} règles)`);
  }
  // N8 — contraste, sur chaque bloc de jetons qui définit --n-accent ET --n-fond (et --n-carte s'il y est).
  const lum = (hex) => { const h = hex.replace('#', ''); const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  let n = 0, mauvais = [];
  for (const j of src.jetons) for (const m of sansCommentaires(j).matchAll(/\{([^{}]*)\}/g)) {
    const v = (k) => (m[1].match(new RegExp('--n-' + k + '\\s*:\\s*(#[0-9A-Fa-f]{6})\\b')) || [])[1];
    const a = v('accent'), f = v('fond'), c = v('carte');
    if (!a || !f) continue;
    n++;
    if (ratio(a, f) < 4.5) mauvais.push(`pastille ${a}/${f} ${ratio(a, f).toFixed(2)}`);
    if (c && ratio(a, c) < 3) mauvais.push(`contour ${a}/${c} ${ratio(a, c).toFixed(2)}`);
  }
  dit(n >= 2 && !mauvais.length, `N8 contraste sur ${n} jeux de jetons : pastille ≥ 4,5:1, contour ≥ 3:1` + (mauvais.length ? ' — ' + mauvais.join(' ; ') : ''));
  return out;
}

const SRC = {
  nouveaute: lire('src/vu/nouveaute.css'), listes: lire('src/natif/listes-cartes.css'), annonces: lire('src/natif/annonces-v5.css'),
  jetons: ['src/natif/jetons.css', 'src/natif/v4-ordinateur.css'].filter((p) => fs.existsSync(path.join(R, p))).map(lire),
};
let ko = 0;
for (const [ok, m] of juger(SRC)) { if (!ok) ko++; console.log((ok ? '✅ ' : '❌ ') + m); }
if (process.argv.includes('--mutation')) {
  const MUT = {
    'anneau retiré': { ...SRC, nouveaute: SRC.nouveaute.replace(/--vrm-nouveau-anneau:[^;]+;/, '--vrm-nouveau-anneau: none;') },
    'filet à gauche remis': { ...SRC, listes: SRC.listes.replace(/box-shadow: var\(--vrm-nouveau-anneau[^;]*;/, 'box-shadow: inset 3px 0 0 var(--n-accent, #3D4B5B), inset 0 0 0 1px var(--n-v3-trait) !important;') },
    'pastille sans fond': { ...SRC, nouveaute: SRC.nouveaute.replace(/(\.vrm-nouveau \{[^}]*?)background: var\(--n-accent, #3D4B5B\);/, '$1') },
    'orange': { ...SRC, nouveaute: SRC.nouveaute.replace('--vrm-nouveau-trait: var(--n-accent, #3D4B5B);', '--vrm-nouveau-trait: #F97316;') },
    'teinte trop forte': { ...SRC, nouveaute: SRC.nouveaute.replace(/(--vrm-nouveau-teinte: color-mix\(in srgb, var\(--n-accent, #3D4B5B\) )\d+%/, '$140%') },
    'tableau sans contour': { ...SRC, nouveaute: SRC.nouveaute.replace(/outline: 2px solid var\(--vrm-nouveau-trait\); outline-offset: -2px;/, '') },
  };
  for (const [nom, s] of Object.entries(MUT)) {
    const rouges = juger(s).filter(([ok]) => !ok).length;
    const change = Object.keys(s).some((k) => s[k] !== SRC[k]);
    if (!change || !rouges) ko++;
    console.log(`${change && rouges ? '✅' : '❌'} mutation « ${nom} » ⇒ ${change ? rouges + ' rouge(s)' : 'non appliquée'}`);
  }
}
console.log(ko ? `\n❌ audit-nouveau-entoure : ${ko} rouge(s)` : '\n✅ audit-nouveau-entoure : vert');
process.exit(ko ? 1 : 0);
