// AUDIT — LES COLIS D'UN POINT SE FONT DÉFILER, LA CARTE DES POINTS VIT UNE SEULE FOIS, L'ARGENT NE SE RECOUVRE PLUS (31 déc. 2026).
//   Exécute src/natif/placeCarte.js et les règles pures de PilePoint/GrapheSemaine ; lit le câblage. Le rendu : scripts/bancs/achats-defiler-carte.cjs.
//   node scripts/audit-colis-defiler-carte.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8'), sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const F = { pile: 'src/natif/ecrans/PilePoint.jsx', v3: 'src/natif/ecrans/AchatsV3.jsx', carte: 'src/natif/CartePoints.jsx', place: 'src/natif/placeCarte.js', ordi: 'src/natif/ecrans/CarteRetraitsOrdi.jsx', fond: 'src/fondCarte.js', graphe: 'src/natif/GrapheSemaine.jsx', css: 'src/natif/ecrans/argent-visuel.css', mois: 'src/natif/ecrans/ArgentMois.jsx', carres: 'src/argent/QuatreCarres.jsx', compta: 'src/ecrans/Compta.jsx' };
const charger = (src) => { const m = { exports: {} }; new Function('module', 'exports', 'require', esbuild.transformSync(src, { loader: 'jsx', format: 'cjs' }).code)(m, m.exports, (x) => (x === 'react' ? { useState: () => [], useRef: () => ({}), useEffect() {}, useLayoutEffect() {}, useId: () => 'x', createElement() {} } : /i18n/.test(x) ? { localeCourante: () => 'fr-FR', tr: (k) => k } : {})); return m.exports; };
function juger(S) {
  const ko = [], dit = (c, m, d) => { if (!c) ko.push(m + (d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 220))); };
  // ── Défiler
  const P = charger(S.pile), d = P.lireDefilement, places = [0, 178, 356, 534, 712];
  dit(d({ gauche: 0, fin: 540, places }).i === 0 && d({ gauche: 180, fin: 540, places }).i === 1 && d({ gauche: 522, fin: 522, places }).i === 4 && d({ gauche: 540, fin: 540, places }).part === 1, 'P1 « 2 / 5 » suit la carte à l’écran ; au bout, c’est la dernière', [d({ gauche: 180, fin: 540, places }), d({ gauche: 540, fin: 540, places })]);
  dit(d({ gauche: -40, fin: 540, places }).part === 0 && d({ gauche: 270, fin: 540, places }).part === 0.5, 'P2 la barre : la part exacte du chemin, jamais hors de sa piste');
  const p = sansCom(S.pile); dit(!/onRetire|partir\(|GlisserRetire/.test(p) && (p.match(/rendre\(x, \{ bouton: true \}\)/g) || []).length === 1 && /eteLot\.current \? \{ bouton: true \} : \{\}/.test(p), 'P3 à plusieurs, chaque carte a son BOUTON « Retiré » ; le défilement n’appelle jamais le retrait ; le dernier d’un lot garde le bouton');
  dit(/actif=\{!!\(retirer && c\.compte && !mode\.bouton\)\}/.test(S.v3) && /mode\.bouton && retirer && c\.compte \? <BoutonRetire/.test(S.v3), 'P4 bouton ⇒ pas de glissement qui retire (jamais les deux sur la même carte)');
  dit(/role="slider"/.test(p) && /aria-valuetext/.test(p) && /ArrowRight/.test(p), 'P5 la barre se lit et se pilote au clavier');
  // ── La carte
  const C = charger(S.place), pts = [{ cle: 'a', lat: 48.65, lon: -2.0 }, { cle: 'b', lat: 48.45, lon: -2.05 }, { cle: 'c', lat: 48.55, lon: -1.75 }], marge = { top: 34, bottom: 50, left: 48, right: 60 };
  const L = C.placerReperes({ cible: pts, tous: pts, largeur: 356, hauteur: 178, marge }), dans = L.every((q) => q.x >= 47.9 && q.x <= 296.1 && q.y >= 33.9 && q.y <= 128.1); dit(dans && L[0].y < L[2].y && L[2].y < L[1].y && L[0].x < L[2].x, 'C1 l’attente : chaque repère dans le cadre, le nord en haut, l’ouest à gauche', L.map((q) => [Math.round(q.x), Math.round(q.y)]));
  const seul = C.placerReperes({ cible: [pts[0]], tous: [pts[0]], largeur: 356, hauteur: 178, marge })[0]; dit(Math.abs(seul.x - 172) < 0.6 && Math.abs(seul.y - 81) < 0.6, 'C2 un seul point : au milieu du cadre', seul);
  const u = C.reunir([{ cle: 'a', n: 5, x: 100, y: 50 }, { cle: 'b', n: 2, x: 130, y: 60 }, { cle: 'c', n: 1, x: 260, y: 50 }]); dit(u.length === 2 && u[0].n === 7 && u[0].cles.join() === 'a,b' && u.reduce((t, x) => t + x.n, 0) === 8, 'C3 deux repères qui se toucheraient n’en font qu’un, la somme est gardée', u);
  const c = sansCom(S.carte); dit(/\}, \[avec, essai, noir, picto\]\);/.test(c) && /v\.mettre\(\); \}, \[cle\]\)/.test(c), 'C4 une donnée relue met les repères à jour, elle ne refait pas la carte');
  dit(/webglcontextlost/.test(c) && /addEventListener\('online', refaire\)/.test(c) && /visibilitychange/.test(c), 'C5 contexte graphique repris, hors ligne à l’ouverture : elle se refait seule');
  dit(/disableRotation\(\)/.test(c) && /touchPitch: false/.test(c) && c.indexOf('doigt(carte, refs.current.fige);') < c.indexOf('await poserFond('), 'C6 à deux doigts elle ne tourne ni ne bascule ; figée dès sa naissance (la page défile)');
  dit(/loseContext\(\)/.test(sansCom(S.fond)) && /if \(webglVu\) return true/.test(S.fond), 'C7 le contexte d’essai est rendu (un téléphone n’en a qu’une poignée)');
  dit(!/const \[[^\]]*setActifGeo\] = React\.useState/.test(S.v3) && /suivre=\{actifGeo\}/.test(S.v3), 'C8 faire défiler la liste ne redessine pas tout l’écran Achats');
  // ── Le graphique d'Aujourd'hui
  const G = charger(S.graphe); dit(!/cheminDoux|<path/.test(sansCom(S.graphe)), 'G1 aucune valeur inventée entre deux jours (sept colonnes, pas de courbe)');
  dit(G.hauteurDe(null, 100) === null && G.hauteurDe(0, 100) === 3 && G.hauteurDe(100, 100) === G.H - 6 && G.hauteurDe(1, 1000) === 8 && G.hauteurDe(0, 0) === 3, 'G2 pas su ⇒ aucune colonne ; 0 € lu : un trait ; la meilleure journée laisse voir sa piste');
  const g = sansCom(S.graphe); dit(/vide = avenir\[i\] \|\| !j\.cle/.test(g) && /data-gs-passu=\{i\}[^>]*>—</.test(g), 'G3 un jour à venir : la piste seule ; un jour pas lu : « — »');
  const c4 = (v) => G.montantCourt(v).replace(/\s/g, ' '); dit([37.5, 126.5, 1250, 9999.6, 12540, 125400, 0.4, 0].map(c4).join('|') === '38|127|1 250|10k|12,5k|125k|1|0' && /!DEJA && !calme\(\)/.test(g), 'G4 le montant arrondi tient dans sa colonne, une vente ne s’écrit jamais « 0 » ; l’entrée se joue une fois, jamais en mouvement réduit', [37.5, 126.5, 1250, 9999.6, 12540, 125400, 0.4, 0].map(c4));
  // ── L'argent
  const css = S.css.replace(/\/\*[\s\S]*?\*\//g, ''); dit(/\.n-arg-recu-ligne \{[^}]*flex-wrap: wrap/.test(css) && /\.n-arg-recu-ligne > \.n-arg-recu-chiffre \{[^}]*min-width: min\(100%, max-content\)/.test(css), 'A1 le montant ne rétrécit jamais sous sa largeur : le rond passe dessous, il ne le recouvre pas');
  dit(!/▲|▼/.test(sansCom(S.carres)) && /vsVendu\.texte \+ ' ' \+ vsVendu\.suite/.test(S.mois) && !/comparerMois\(/.test(S.mois), 'A2 une seule écriture de l’écart : le carré et le détail disent la même phrase');
  dit(/data-arg-v4-detail/.test(S.mois) && !/data-arg-v4-feuille[\s\S]{0,2600}\{panneau\}<\/div>\s*<\/Feuille>\s*<Feuille/.test(S.mois), 'A3 le menu « ⋯ » ne porte plus l’écran entier d’une question');
  dit(/function EcheanceJour/.test(S.compta) && /due\.toDateString\(\) !== new Date\(\)\.toDateString\(\)\) return null/.test(S.compta) && /echeance: qD\.echeance \|\| null/.test(S.compta) && /\{echeanceJour\}/.test(S.mois), 'A4 le jour J, l’échéance URSSAF est en tête d’Argent (et seulement si elle n’est pas notée déclarée)');
  return ko;
}
const S0 = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, lire(f)])); let mal = 0; const ko = juger(S0); mal += ko.length; console.log(ko.length ? '❌ ' + ko.join('\n❌ ') : '✅ audit-colis-defiler-carte : 21 contrôles');
if (process.argv.includes('--mutation')) {
  const M = [['defile-fin', 'pile', 'if (g >= fin - 2) return { i: n - 1, part: 1 };', ''], ['lot-glisse', 'pile', 'eteLot.current ? { bouton: true } : {}', '{}'], ['deux-gestes', 'v3', 'retirer && c.compte && !mode.bouton)', 'retirer && c.compte)'], ['nord-en-bas', 'place', '0.5 - Math.log', '0.5 + Math.log'], ['somme-perdue', 'place', 'v.n += Number(p.n) || 0;', ''], ['carte-refaite', 'carte', '[avec, essai, noir, picto]', '[avec, essai, noir, picto, cle]'], ['contexte-perdu', 'carte', "'webglcontextlost'", "'autre'"], ['rotation', 'carte', 'c.touchZoomRotate.disableRotation();', ''], ['webgl-garde', 'fond', 'if (e) e.loseContext();', ''], ['montant-coupe', 'graphe', 'if (n < 10000)', 'if (n < 1e9)'], ['pas-su-zero', 'graphe', 'v == null ? null : !(v > 0)', '!(v > 0)'], ['avenir-plein', 'graphe', 'vide = avenir[i] || !j.cle', 'vide = !j.cle'], ['entree-toujours', 'graphe', '!DEJA && !calme()', 'true'], ['rond-dessus', 'css', 'min-width: min(100%, max-content)', 'min-width: 0'], ['echeance-toujours', 'compta', ' || due.toDateString() !== new Date().toDateString()', '']];
  for (const [nom, k, a, b] of M) { if (!S0[k].includes(a)) { console.log('❌ mutation introuvable : ' + nom); mal++; continue; } let r; try { r = juger({ ...S0, [k]: S0[k].split(a).join(b) }); } catch (e) { r = ['plante']; } console.log((r.length ? '✅ rouge ' : '❌ VERTE ') + nom + (r[0] ? ' (' + r[0].slice(0, 50) + ')' : '')); if (!r.length) mal++; }
}
process.exit(mal ? 1 : 0);
