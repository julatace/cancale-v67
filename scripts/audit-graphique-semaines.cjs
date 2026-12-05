// ════════════════════════════════════════════════════════════════════════════
//  LE VENDU PAR SEMAINE (ET PAR JOUR, PAR MOIS) — UNE SEULE PLACE : L'ÉVOLUTION
//        node scripts/audit-graphique-semaines.cjs [--prouve]
//  Histoire : le 8 nov. (« beauté ») « Vendu par semaine » façon Santé (src/GraphiqueSemaines.jsx) ; le 1er déc.
//  l'Évolution du panorama (src/natif/ecrans/StatsPanorama.jsx) redessine les mêmes semaines, avec le reçu et le
//  bénéfice brut. Le 5 déc. (stats sans doublon, §7 : un nombre s'écrit une fois) les trois cartes qui les redisaient
//  — « Vendu par semaine » façon Santé, la carte des barres de la période (`sv-barres`) et « Vendu et reçu » (`sp-vr`) —
//  sont retirées ; ce qu'elles seules disaient passe dans l'Évolution. Cet audit garde LES MÊMES RÈGLES qu'avant, sur
//  la place qui reste :
//  · la règle de « Vendu » : l'Évolution est nourrie de `liveStats.venduLignes` (`ventesFaites`) par `serieEvolution` ;
//  · « au moins » quand une plateforme manque (ou des ventes non comptées), les manquants NOMMÉS ;
//  · l'écart d'une barre à la précédente : jamais un % sur une barre d'avant à 0 €, jamais sur un minimum, jamais sur
//    la barre en cours (pas finie) ;
//  · un tableau pour le lecteur d'écran, le clavier (← →), le détail annoncé (aria-live) ;
//  · les ventes sans date de versement DITES (« dans aucune barre ») et la raison d'un reçu pas lu ;
//  · un nombre, une place : aucune autre carte de Statistiques ne redessine ces barres.
//  `--prouve` : chaque mutation ⇒ au moins un rouge.
// ════════════════════════════════════════════════════════════════════════════
require('./_source-app.cjs').brancher();
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const R = path.join(__dirname, '..');
const STATS = path.join(R, 'src', 'ecrans', 'Stats.jsx'), PANO = path.join(R, 'src', 'natif', 'ecrans', 'StatsPanorama.jsx');
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function verifier({ stats, pano }, bavard = true) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
  const S = sansCommentaires(stats), P = sansCommentaires(pano);
  // La règle de l'écart (exécutée, pas lue) : la MÊME `ecartSur` que les puces des tuiles.
  const M = await import(pathToFileURL(path.join(R, 'src', 'statsPanorama.js')).href);
  const e1 = M.ecartSur(150.5, 120), e0 = M.ecartSur(80, 0), eP = M.ecartSur(80, 40, { partiel: true });
  dit(e1 && e1.pct === 25 && e1.sens === 'hausse' && e0 === null && eP === null, 'écart : +25 % sur la barre d’avant ; aucun % après une barre à 0 € ni sur un minimum', JSON.stringify({ e1, e0, eP }));
  // Branchement : la règle de « Vendu ».
  dit(/const vendu = liveStats \? liveStats\.venduLignes : undefined;/.test(S) && /serieEvolution\(\{\s*lignes: vendu,/.test(S), 'Statistiques nourrit l’Évolution de liveStats.venduLignes (la règle de « Vendu », `ventesFaites`)');
  dit(/const partielEvo = manque\.length > 0 \|\| nonCompteesDe\(/.test(S) && /partiel=\{partielEvo\} manque=\{manque\}/.test(S), 'une plateforme pas lue (ou des ventes non comptées) ⇒ l’Évolution le sait, les manquants passés par leur nom');
  dit(/\{tr\('pano\.vendu'\)\} <b>\{val\(x0\.vendu, partiel\)\}<\/b>/.test(P) && /<td>\{val\(x\.vendu, partiel\)\}<\/td>/.test(P), 'le vendu d’une barre (détail et tableau) dit « au moins » quand il est un minimum');
  dit(/tr\('pano\.sansAuMoins', \{ sites: manque\.join\(', '\) \}\)/.test(P), '« Sans X : au moins » — le site manquant nommé');
  dit(/const ecartAvant = \(i\) => \(i > 0 && !partiel && !B\[i\]\.enCours \? ecartSur\(B\[i\]\.vendu, B\[i - 1\]\.vendu\) : null\);/.test(P), 'écart à la barre d’avant : jamais sur un minimum ni sur la barre en cours');
  dit(/aDater=\{aDaterEvo\}/.test(S) && /aDater > 0 \? tr\('pano\.aDater'/.test(P), 'les ventes sans date de versement sont dites (dans aucune barre)');
  dit(/tr\('pano\.recuRaison\.' \+ \(RAISONS_RECU\[S\.raison\] \|\| 'absente'\)\)/.test(P), 'un reçu pas lu dit SA raison (absent, trop ancien, illisible, en cours)');
  dit(/<table data-pano-tableau="">/.test(P) && /data-pano-ventes-ligne=\{x\.n\}/.test(P) && /ArrowLeft/.test(P) && /aria-live="polite"/.test(P), 'tableau pour le lecteur d’écran (avec les ventes de chaque barre), flèches du clavier, détail annoncé');
  // Un nombre, une place.
  dit(!/<GraphiqueSemaines\b|function VenduParSemaineSante|'sv-barres'|'sp-vr'|function GraphiqueVenduRecu/.test(S), 'aucune autre carte de Statistiques ne redessine ces barres (Santé, barres de la période, Vendu et reçu)');
  dit(/evolution=\{sansPanorama \? evolutionCarte : null\}/.test(S) && /\{tVendu\}\{tBenef\}\s*\{evolutionCarte\}/.test(S), 'l’Évolution : dans le panorama, ou (sous l’Aperçu natif, sans panorama) dans « Plus de chiffres » — jamais les deux');
  dit(/const grainsEvo = sansPanorama \? \['jour', 'semaine'\] : null;/.test(S), 'sous l’Aperçu natif, pas de grain « Mois » (il redirait « Chiffre d’affaires » mois par mois)');
  return ko;
}
(async () => {
  const b = { stats: fs.readFileSync(STATS, 'utf8'), pano: fs.readFileSync(PANO, 'utf8') };
  const ko = await verifier(b);
  if (process.argv.includes('--prouve')) {
    const M = [
      ['« au moins » perdu (branchement)', (x) => ({ ...x, stats: x.stats.replace('partiel={partielEvo} manque={manque}', 'partiel={false} manque={manque}') })],
      ['« au moins » perdu (détail)', (x) => ({ ...x, pano: x.pano.replace("<b>{val(x0.vendu, partiel)}</b>", '<b>{val(x0.vendu, false)}</b>') })],
      ['écart sur la barre en cours', (x) => ({ ...x, pano: x.pano.replace('i > 0 && !partiel && !B[i].enCours ?', 'i > 0 && !partiel ?') })],
      ['ventes à dater tues', (x) => ({ ...x, stats: x.stats.replace('aDater={aDaterEvo}', 'aDater={0}') })],
      ['raison du reçu générique', (x) => ({ ...x, pano: x.pano.replace("tr('pano.recuRaison.' + (RAISONS_RECU[S.raison] || 'absente'))", "tr('pano.recuRaison.absente')") })],
      ['plus de ventes au tableau', (x) => ({ ...x, pano: x.pano.replace('<td data-pano-ventes-ligne={x.n}>{x.n}</td>', '') })],
      ['« Vendu par semaine » remis', (x) => ({ ...x, stats: x.stats.replace('function StatsDetaillees(', 'function VenduParSemaineSante() { return null; }\nfunction StatsDetaillees(') })],
      ['« Mois » sous l’Aperçu', (x) => ({ ...x, stats: x.stats.replace("const grainsEvo = sansPanorama ? ['jour', 'semaine'] : null;", 'const grainsEvo = null;') })],
    ];
    let rates = 0;
    for (const [nom, mut] of M) { const m = mut(b); if (JSON.stringify(m) === JSON.stringify(b)) { console.log('KO  mutation sans effet : ' + nom); rates++; continue; } const k = await verifier(m, false); console.log((k ? 'OK  mutation rouge : ' : 'KO  mutation VERTE : ') + nom); if (!k) rates++; }
    if (rates) process.exit(1);
  }
  console.log(ko ? `\n${ko} échec(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
