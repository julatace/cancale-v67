// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « NOUVEAU » BIEN ENTOURÉ   —   node scripts/audit-nouveau-entoure.cjs [--mutation]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « je voudrais une vraie surbrillance » (colis à retirer) ; « tout ce qui est nouveau depuis la dernière
// connexion doit être beau, clair, bien entouré ; là, c'est dégueulasse ». UNE feuille, src/vu/nouveaute.css (posée par
// MarqueNouveau, src/vu/Nouveaute.jsx), pour toute l'app. Ce que l'audit exige, sur le CSS (lecture seule, aucun navigateur) :
//   N1 la rangée / carte hôte : un anneau FIN (1 à 2 px) DEDANS, de l'accent du thème EN TRANSPARENCE (30 à 50 %), posé en style de
//      l'élément par MarqueNouveau (`peindreHote`, `!important` : aucune couche d'écran ne le recouvre) avec les jetons de la feuille ;
//      une suite d'hôtes collés (une liste) : la barre de 3 px à gauche au lieu de l'anneau (`data-vrm-nouveau-suite`, rien ne s'empile) ;
//   N2 un fond teinté de l'accent, léger (≤ 12 %), en IMAGE par-dessus la couleur de la carte (jamais sa couleur remplacée) ;
//   N3 une pastille « Nouveau » : pleine à l'accent, arrondie, texte à la couleur du fond ;
//   N4 une ligne de tableau : AUCUNE boîte (ni ombre ni outline sur <tr>), le fond sur chaque cellule, une barre d'accent de 3 px
//      arrondie à gauche ;
//   N5 ni orange, ni rouge, ni violet dans la feuille ;
//   N6 mouvement réduit : aucune transition ; aucune animation qui boucle sur la marque ;
//   N7 les cartes v3 (Ventes, Annonces) qui repeignent l'hôte gardent le MÊME anneau (plus de filet à gauche seul) ;
//   N8 contraste, pour chaque jeu de jetons qui définit l'accent et le fond : pastille ≥ 4,5:1 ; l'anneau (accent à sa transparence
//      sur la carte) se distingue de la carte ≥ 2,5:1.
// `--mutation` : rejoue l'audit sur des copies affaiblies — chacune DOIT être rouge. Sur le code d’avant (d4755cac0) : N1, N3, N4,
// N6 (la diode qui pulse), N7 ×2 rouges. (24 déc., 2ᵉ jet, après les captures de l'orchestrateur : « un cadre noir épais, pas une
// surbrillance » ; Messages sans rien ; tableau coupé et doublé ⇒ anneau fin transparent, style de l'hôte, barre dans un tableau.)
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
  const anneau = varDe('vrm-nouveau-anneau'), trait = varDe('vrm-nouveau-trait'), suite = varDe('vrm-nouveau-anneau-suite');
  const ep = Number((anneau.match(/inset\s+0\s+0\s+0\s+([\d.]+)px\s+var\(--vrm-nouveau-trait\)/) || [])[1]);
  const tp = Number((trait.match(/color-mix\(in srgb,\s*var\(--n-accent[^)]*\)\s*(\d+)%,\s*transparent\)/) || [])[1]);
  const jsx = src.jsx || '';
  const peint = /h\.style\.setProperty\('box-shadow',\s*'var\(--vrm-nouveau-ombre-hote\)',\s*'important'\)/.test(jsx) && /peindreHote\(h,/.test(jsx);
  const ombreHote = varDe('vrm-nouveau-ombre-hote');
  const regleSuite = regles.find((r) => /\[data-vrm-nouveau-suite="1"\]/.test(r.sel));
  dit(ep >= 1 && ep <= 2 && tp >= 30 && tp <= 50 && /var\(--vrm-nouveau-anneau\)/.test(ombreHote) && peint
    && regleSuite && /--vrm-nouveau-ombre-hote\s*:\s*var\(--vrm-nouveau-anneau-suite\)/.test(regleSuite.decl) && /^inset 3px 0 0 var\(--n-accent/.test(suite) && /prec\.setAttribute\('data-vrm-nouveau-suite'/.test(jsx),
    `N1 anneau fin dedans (${ep} px), accent à ${tp} %, posé en style de l'hôte, une suite collée en barre + teinte (rien d'empilé)`);
  const teinte = varDe('vrm-nouveau-teinte'), teinteF = varDe('vrm-nouveau-teinte-fort');
  const pc = (t) => Number((t.match(/var\(--n-accent[^)]*\)\s*(\d+)%/) || [])[1]);
  dit(pc(teinte) > 0 && pc(teinte) <= 12 && pc(teinteF) > 0 && pc(teinteF) <= 12 && /h\.style\.setProperty\('background-image',\s*'linear-gradient\(var\(--vrm-nouveau-fond-hote\)/.test(jsx) && !/setProperty\('background-color'/.test(jsx),
    `N2 fond teinté léger (${pc(teinte)} %, fort ${pc(teinteF)} %), en image par-dessus la carte`);
  const pastille = regles.find((r) => /^\.vrm-nouveau$/.test(r.sel));
  dit(pastille && /background\s*:\s*var\(--n-accent/.test(pastille.decl) && /border-radius\s*:\s*999px/.test(pastille.decl) && /(^|;)\s*color\s*:\s*var\(--n-fond/.test(pastille.decl),
    'N3 pastille « Nouveau » pleine à l\'accent, arrondie, texte à la couleur du fond');
  const trR = de(/\btr(:is\(|\[)[^{]*data-vrm-nouveau="(1|fort)"/);
  const trBoite = trR.filter((r) => /^[^,]*tr[^>]*$/.test(r.sel.split(',').pop()) && !/>\s*td/.test(r.sel));
  const tdFond = trR.find((r) => />\s*td\s*$/.test(r.sel) && /background-image\s*:\s*linear-gradient\(var\(--vrm-nouveau-fond-hote\)/.test(r.decl));
  const barre = trR.find((r) => /td:first-child::before/.test(r.sel) && /width\s*:\s*3px/.test(r.decl) && /border-radius\s*:\s*[1-9]/.test(r.decl) && /background\s*:\s*var\(--n-accent/.test(r.decl));
  dit(trBoite.length && trBoite.every((r) => /box-shadow\s*:\s*none/.test(r.decl) && /outline\s*:\s*none/.test(r.decl)) && tdFond && barre && /tagName === 'TR'/.test(jsx),
    'N4 tableau : aucune boîte, le fond sur chaque cellule, barre d\'accent de 3 px arrondie à gauche');
  const interdit = css.match(/#(?:F97316|FB923C|EA580C|C2410C|FF9500|FF9F0A|F59E0B|D97706|FF3B30|FF453A|DC2626|EF4444|8B5CF6|7C3AED|AF52DE)\b|\b(?:orange|red|purple|violet)\b/i);
  dit(!interdit, 'N5 ni orange, ni rouge, ni violet' + (interdit ? ` (« ${interdit[0]} »)` : ''));
  const reduit = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^@]*\[data-vrm-nouveau\][^}]*transition:\s*none/.test(css);
  const boucle = regles.some((r) => /vrm-nouveau(?!-diode)|data-vrm-nouveau/.test(r.sel) && !/^\.vrm-nav/.test(r.sel) && /animation\s*:\s*(?!none)/.test(r.decl));
  dit(reduit && !boucle, 'N6 mouvement réduit respecté, aucune animation qui boucle sur la marque ou l\'hôte');
  for (const [nom, s] of [['natif/listes-cartes.css', src.listes], ['natif/annonces-v5.css', src.annonces]]) {
    const rs = [...sansCommentaires(s).matchAll(/([^{}]+\[data-vrm-nouveau="(?:1|fort)"\][^{}]*)\{([^{}]*)\}/g)];
    dit(rs.length >= 2 && rs.every((m) => /box-shadow\s*:\s*var\(--vrm-nouveau-ombre-hote/.test(m[2]) && /--vrm-nouveau-fond-hote/.test(m[2]) && !/inset 3px 0 0/.test(m[2])), `N7 ${nom} : les cartes repeintes gardent l'anneau et la teinte (${rs.length} règles)`);
  }
  // N8 — contraste, sur chaque bloc de jetons qui définit --n-accent ET --n-fond (et --n-carte s'il y est).
  const lum = (hex) => { const h = hex.replace('#', ''); const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const TRAIT = (tp || 0) / 100;
  let n = 0, mauvais = [];
  for (const j of src.jetons) for (const m of sansCommentaires(j).matchAll(/\{([^{}]*)\}/g)) {
    const v = (k) => (m[1].match(new RegExp('--n-' + k + '\\s*:\\s*(#[0-9A-Fa-f]{6})\\b')) || [])[1];
    const a = v('accent'), f = v('fond'), c = v('carte');
    if (!a || !f) continue;
    n++;
    if (ratio(a, f) < 4.5) mauvais.push(`pastille ${a}/${f} ${ratio(a, f).toFixed(2)}`);
    if (c) { const mel = '#' + [0, 2, 4].map((k) => { const x = parseInt(a.slice(1 + k, 3 + k), 16), y = parseInt(c.slice(1 + k, 3 + k), 16); return Math.round(x * TRAIT + y * (1 - TRAIT)).toString(16).padStart(2, '0'); }).join('');
      if (ratio(mel, c) < 2.5) mauvais.push(`anneau ${mel} sur ${c} ${ratio(mel, c).toFixed(2)}`); }
  }
  dit(n >= 2 && !mauvais.length, `N8 contraste sur ${n} jeux de jetons : pastille ≥ 4,5:1, anneau ≥ 2,5:1` + (mauvais.length ? ' — ' + mauvais.join(' ; ') : ''));
  return out;
}

const SRC = {
  nouveaute: lire('src/vu/nouveaute.css'), jsx: lire('src/vu/Nouveaute.jsx'), listes: lire('src/natif/listes-cartes.css'), annonces: lire('src/natif/annonces-v5.css'),
  jetons: ['src/natif/jetons.css', 'src/natif/v4-ordinateur.css'].filter((p) => fs.existsSync(path.join(R, p))).map(lire),
};
let ko = 0;
for (const [ok, m] of juger(SRC)) { if (!ok) ko++; console.log((ok ? '✅ ' : '❌ ') + m); }
if (process.argv.includes('--mutation')) {
  const MUT = {
    'anneau retiré': { ...SRC, nouveaute: SRC.nouveaute.replace(/--vrm-nouveau-anneau:[^;]+;/, '--vrm-nouveau-anneau: none;') },
    'cadre épais opaque (1er jet)': { ...SRC, nouveaute: SRC.nouveaute.replace(/--vrm-nouveau-trait:[^;]+;/, '--vrm-nouveau-trait: var(--n-accent, #3D4B5B);').replace(/inset 0 0 0 1\.5px var\(--vrm-nouveau-trait\)/, 'inset 0 0 0 2px var(--vrm-nouveau-trait)') },
    'pas posé en style de l\'hôte': { ...SRC, jsx: SRC.jsx.replace("h.style.setProperty('box-shadow', 'var(--vrm-nouveau-ombre-hote)', 'important');", '') },
    'voisins doublés': { ...SRC, nouveaute: SRC.nouveaute.replace('[data-vrm-nouveau-suite="1"] { --vrm-nouveau-ombre-hote: var(--vrm-nouveau-anneau-suite); }', '') },
    'suite en boîtes empilées': { ...SRC, nouveaute: SRC.nouveaute.replace(/--vrm-nouveau-anneau-suite:[^;]+;/, '--vrm-nouveau-anneau-suite: var(--vrm-nouveau-anneau);') },
    'couleur de la carte remplacée': { ...SRC, jsx: SRC.jsx.replace("h.style.setProperty('background-image', 'linear-gradient(var(--vrm-nouveau-fond-hote), var(--vrm-nouveau-fond-hote))', 'important');", "h.style.setProperty('background-color', 'var(--vrm-nouveau-fond-hote)', 'important');") },
    'filet à gauche remis': { ...SRC, listes: SRC.listes.replace(/box-shadow: var\(--vrm-nouveau-ombre-hote[^;]*;/, 'box-shadow: inset 3px 0 0 var(--n-accent, #3D4B5B), inset 0 0 0 1px var(--n-v3-trait) !important;') },
    'pastille sans fond': { ...SRC, nouveaute: SRC.nouveaute.replace(/(\.vrm-nouveau \{[^}]*?)background: var\(--n-accent, #3D4B5B\);/, '$1') },
    'orange': { ...SRC, nouveaute: SRC.nouveaute.replace(/--vrm-nouveau-trait:[^;]+;/, '--vrm-nouveau-trait: #F97316;') },
    'teinte trop forte': { ...SRC, nouveaute: SRC.nouveaute.replace(/(--vrm-nouveau-teinte: color-mix\(in srgb, var\(--n-accent, #3D4B5B\) )\d+%/, '$140%') },
    'tableau en boîte': { ...SRC, nouveaute: SRC.nouveaute.replace('outline: none; box-shadow: none !important;', 'outline: 2px solid var(--n-accent); outline-offset: -2px;') },
    'tableau sans barre': { ...SRC, nouveaute: SRC.nouveaute.replace(/width: 3px; border-radius: 3px; background: var\(--n-accent, #3D4B5B\);/, '') },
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
