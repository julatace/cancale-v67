// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « RELIER » — DE VRAIES SUGGESTIONS, LES PLUS RÉCENTES D'ABORD (18 déc. 2026, lot relier-achat-suggestions)
//  node scripts/audit-relier-proches.cjs [--mutation]
// ════════════════════════════════════════════════════════════════════════════
// Julien (18 déc.) : « il faut que ça propose des vraies annonces qui ont un rapport avec l'article qui doit être relié […]
// je publie une paire pour la première fois aujourd'hui : soit les retraits les plus récents, soit les annonces qui
// correspondent le plus. » Avant : une Sacai sous une Puma (la feuille tombait sur « Tous », trié par date).
// Ce que cet audit tient, en EXÉCUTANT src/relier/feuilleRelier.js (`sectionsRelier`, la fonction que la feuille appelle) avec
// les vraies règles de lecture de l'app (extractBrand / extractColors / extractModel, extraites de src/App.jsx) :
//   P1 depuis un ACHAT Puma : l'article Puma mis en ligne AUJOURD'HUI est la 1re suggestion, l'ancien le suit ;
//   P2 jamais une autre marque (Sacai, Nike), ni aucun mot de modèle commun (RS-X), ni une taille ou une couleur contraires ;
//   P3 peu de choix : 5 suggestions au plus ; le reste dans « Voir tout » (cherchable : « sacai » le trouve) ;
//   P4 depuis une ANNONCE Puma mise en ligne aujourd'hui : l'achat RETIRÉ le plus récemment d'abord ; un achat commandé après
//      la mise en ligne n'est jamais proposé ;
//   P5 marque de la cible pas sue ⇒ aucune suggestion (jamais « au hasard ») ; « Pas celui-ci » (refusé) ne revient pas ;
//   P6 50 articles identiques : 5 suggestions, AUCUNE marquée « meilleure » (seul SON toucher relie) ;
//   P7 rien n'écrit : le module n'a ni stockage ni « relier » ; la feuille ne relie que par le toucher de « Relier » ; l'app
//      passe la cible LUE et les règles aux DEUX feuilles (depuis un article, depuis un achat) ; « Voir tout » ≥ 44 px.
// `--mutation` : chaque règle affaiblie dans une copie de src/ doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

const MUTS = {
  marque: ['src/relier/prochesRelier.js', "if (me ? !memeMarque(me, marque) : !titrePorteMarque(titre, marque)) continue;", ''],
  mots: ['src/relier/prochesRelier.js', 'if (!communs.length) continue;', "if (!communs.length) communs.push('x');"],
  fraicheur: ['src/relier/prochesRelier.js', 'score += POIDS_PROCHES.frais * Math.exp', 'score += 0 * Math.exp'],
  taille: ['src/relier/prochesRelier.js', 'if (tailleC && tailleE && tailleC !== tailleE) continue;', ''],
  chrono: ['src/relier/prochesRelier.js', 'if (Number.isFinite(cible.avantMs) && Number.isFinite(t) && !(t < cible.avantMs)) continue;', ''],
  max: ['src/relier/feuilleRelier.js', 'max = MAX_PROCHES,', 'max = 99,'],
  branche: ['src/relier/feuilleRelier.js', 'if (cible && lecture) {', 'if (false) {'],
  autresDevant: ['src/relier/feuilleRelier.js', 'for (const s of tete) pousser(s);', 'for (const s of brutes) pousser(s);'],
  refus: ['src/relier/prochesRelier.js', 'if (cible.refuses instanceof Set && cible.refuses.has(String(el.cle))) continue;', ''],
};

async function lancer(SRC, bavard = true) {
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
  const APP = fs.readFileSync(path.join(SRC, 'App.jsx'), 'utf8');
  const bout = (debut, fin) => { const a = APP.indexOf(debut); const b = APP.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('introuvable : ' + debut); return APP.slice(a, b + fin.length); };
  const ctx = {};
  vm.runInNewContext([bout('const KNOWN_BRANDS=[', '];'), bout('function extractBrand(text){', '\n}'), bout('const COULEURS = {', '\n};'),
    bout('function extractColors(text){', '\n}'), bout('const KNOWN_MODELS = [', '];'), bout('function extractModel(text){', '\n}'), bout('function contientModele(t,k){', '\n}'),
    'this.extractBrand=extractBrand; this.extractColors=extractColors; this.extractModel=extractModel;'].join('\n'), ctx);
  const lecture = { marqueDe: ctx.extractBrand, couleursDe: ctx.extractColors, modeleDe: ctx.extractModel };
  const { sectionsRelier } = await import(pathToFileURL(path.join(SRC, 'relier/feuilleRelier.js')).href + '?' + Math.random());

  const J = 86400e3, MAINT = Date.parse('2026-12-18T15:00:00');
  const auj = MAINT - 2 * 3600e3, hier = MAINT - J;
  const cles = (r) => r.suggestions.map((s) => s.el.cle);

  // ── Depuis un ACHAT (Puma) : les articles ──
  const achat = { titre: 'Puma Suede Classic noir 42', photo: '' };
  const articles = [
    { cle: 'sacai', titre: 'Nike x Sacai LDWaffle noir 42', marque: 'Nike', taille: '42', t: auj, tFrais: auj },
    { cle: 'airmax', titre: 'Nike Air Max 90 noir', marque: 'Nike', taille: '42', t: auj, tFrais: auj },
    { cle: 'blazer', titre: 'Sacai Blazer noir 42', marque: 'Sacai', taille: '42', t: auj, tFrais: auj },
    { cle: 'suede-ancien', titre: 'Puma Suede Classic noir', marque: 'Puma', taille: '42', t: MAINT - 20 * J, tFrais: MAINT - 20 * J },
    { cle: 'rsx', titre: 'Puma RS-X noir', marque: 'Puma', taille: '42', t: auj, tFrais: auj },
    { cle: 'suede-44', titre: 'Puma Suede Classic noir', marque: 'Puma', taille: '44', t: auj, tFrais: auj },
    { cle: 'suede-rouge', titre: 'Puma Suede Classic rouge', marque: 'Puma', taille: '42', t: auj, tFrais: auj },
    { cle: 'adidas-classic', titre: 'Adidas Suede Classic noir 42', marque: 'Adidas', taille: '42', t: auj, tFrais: auj },
    // Mis en ligne aujourd'hui, SANS taille écrite : il passe quand même devant l'ancien (taille 42 confirmée) — la fraîcheur.
    { cle: 'suede-auj', titre: 'Puma Suede Classic noir', marque: 'Puma', taille: '', t: auj, tFrais: auj },
  ];
  const a = sectionsRelier({ elements: articles, cible: achat, lecture, maintenant: MAINT });
  dit(cles(a)[0] === 'suede-auj', 'P1 depuis un achat Puma : l’article Puma mis en ligne AUJOURD’HUI vient en tête', cles(a));
  dit(cles(a).indexOf('suede-ancien') === 1, 'P1 … l’ancien Puma Suede le suit', cles(a));
  const interdits = ['sacai', 'airmax', 'blazer', 'rsx', 'suede-44', 'suede-rouge', 'adidas-classic'];
  dit(!cles(a).some((k) => interdits.includes(k)), 'P2 jamais Sacai, Nike, ni une Adidas « Suede Classic » (autre marque), ni RS-X (aucun mot commun), ni taille 44, ni rouge', cles(a));
  const s0 = a.suggestions[0] || { morceaux: [] };
  const s1 = a.suggestions[1] || { morceaux: [] };
  dit(s0.morceaux.some((m) => m.cle === 'modele') && s1.morceaux.some((m) => m.cle === 'taille'), 'P1 chaque suggestion dit POURQUOI (modèle, taille)', [s0.morceaux, s1.morceaux]);
  dit(a.suggestions.every((s) => !s.meilleure), 'P1 une suggestion « proche » n’est jamais marquée « meilleure »');
  const b = sectionsRelier({ elements: articles, cible: achat, lecture, maintenant: MAINT, q: 'sacai' });
  dit(b.liste.some((x) => x.cle === 'sacai') && !a.liste.some((x) => cles(a).includes(x.cle)), 'P3 « Voir tout » garde le reste, cherchable (« sacai »), sans redire les suggestions');

  // ── Depuis une ANNONCE Puma mise en ligne aujourd'hui : les achats ──
  const annonce = { titre: 'Puma Suede Classic noir', marque: 'Puma', taille: '42', couleur: '', avantMs: auj };
  const achats = [
    { cle: 'tx-vieux', titre: 'Puma Suede noir 42', t: MAINT - 40 * J, tFrais: MAINT - 30 * J },
    { cle: 'tx-hier', titre: 'Puma suede classic 42', t: MAINT - 10 * J, tFrais: hier },
    { cle: 'tx-sacai', titre: 'Nike Sacai Vaporwaffle 42', t: MAINT - 5 * J, tFrais: hier },
    { cle: 'tx-apres', titre: 'Puma Suede Classic noir 42', t: MAINT - 3600e3, tFrais: MAINT - 3600e3 },
    { cle: 'tx-jordan', titre: 'Jordan 1 Mid noir 42', t: MAINT - 4 * J, tFrais: hier },
  ];
  const c = sectionsRelier({ elements: achats, cible: annonce, lecture, maintenant: MAINT });
  dit(cles(c)[0] === 'tx-hier' && cles(c)[1] === 'tx-vieux', 'P4 depuis une annonce : l’achat RETIRÉ hier d’abord, puis le plus ancien', cles(c));
  dit(!cles(c).includes('tx-apres'), 'P4 un achat commandé APRÈS la mise en ligne n’est jamais proposé', cles(c));
  dit(!cles(c).includes('tx-sacai') && !cles(c).includes('tx-jordan'), 'P4 ni Sacai ni Jordan sous une Puma', cles(c));

  // ── P5 ──
  const d = sectionsRelier({ elements: articles, cible: { titre: 'Chaussures noires 42' }, lecture, maintenant: MAINT });
  dit(d.suggestions.length === 0 && d.liste.length === articles.length, 'P5 marque de la cible pas sue : aucune suggestion, tout reste dans la liste');
  const e = sectionsRelier({ elements: articles, cible: { ...achat, refuses: new Set(['suede-auj']) }, lecture, maintenant: MAINT });
  dit(!cles(e).includes('suede-auj') && cles(e)[0] === 'suede-ancien', 'P5 « Pas celui-ci » : le couple refusé ne revient pas', cles(e));

  // ── P6 ──
  const cinquante = Array.from({ length: 50 }, (_, i) => ({ cle: 'p' + i, titre: 'Puma Suede Classic noir 42', marque: 'Puma', taille: '42', t: MAINT - (i + 1) * J, tFrais: MAINT - (i + 1) * J }));
  const f = sectionsRelier({ elements: cinquante, cible: achat, lecture, maintenant: MAINT });
  dit(f.suggestions.length === 5 && f.suggestions.every((s) => !s.meilleure) && f.liste.length === 45, `P3/P6 50 identiques : 5 suggestions (${f.suggestions.length}), aucune « meilleure », 45 dans « Voir tout »`);
  dit(cles(f)[0] === 'p0', 'P6 … la plus récente d’abord', cles(f).slice(0, 3));
  const g = sectionsRelier({ elements: articles, cible: achat, lecture, maintenant: MAINT, propositions: { meilleure: { cle: 'suede-ancien' }, autres: [], egalite: false } });
  dit(cles(g)[0] === 'suede-ancien' && g.suggestions[0].meilleure && cles(g)[1] === 'suede-auj', 'P6 la proposition pondérée reste en tête, les proches la complètent', cles(g));

  // P6 bis — une AUTRE proposition de la règle pondérée (pas « meilleure ») ne passe pas devant l'article d'aujourd'hui (mesuré au
  // banc : la règle d'avant classait l'annonce d'il y a 5 jours devant celle d'aujourd'hui).
  const h = sectionsRelier({ elements: articles, cible: achat, lecture, maintenant: MAINT, propositions: { meilleure: null, autres: [{ cle: 'suede-ancien', morceaux: [{ cle: 'taille', vars: { taille: '42' } }] }], egalite: false } });
  dit(cles(h)[0] === 'suede-auj' && cles(h)[1] === 'suede-ancien' && !h.suggestions[1].proche, 'P6 une autre proposition pondérée se range par fraîcheur : aujourd’hui d’abord, sa raison gardée', cles(h));

  // ── P7 — les sources ──
  const mod = sansCommentaires(fs.readFileSync(path.join(SRC, 'relier/prochesRelier.js'), 'utf8'));
  dit(!/localStorage|\bsave\(|fetch\(|relierAchat|gesteVrm/.test(mod), 'P7 le module n’écrit rien (ni stockage, ni réseau, ni « relier »)');
  const fe = sansCommentaires(fs.readFileSync(path.join(SRC, 'relier/FeuilleRelier.jsx'), 'utf8'));
  const appels = fe.match(/onRelier\(/g) || [];
  dit(appels.length === 1 && /onClick=\{\(\) => relier\(el\)\}/.test(fe), 'P7 la feuille ne relie que par le toucher de « Relier » d’une rangée');
  dit(/data-fr-voir-tout/.test(fe) && /cibleLue/.test(fe) && /lecture/.test(fe), 'P7 la feuille passe la cible lue et les règles, « Voir tout » existe');
  const compta = sansCommentaires(fs.readFileSync(path.join(SRC, 'ecrans/Comptabilite.jsx'), 'utf8'));
  const feuilles = compta.split('<FeuilleRelier ').slice(1).map((x) => x.slice(0, x.indexOf('/>')));
  dit(feuilles.length >= 2 && feuilles.every((x) => /cibleLue=\{/.test(x) && /lecture=\{lectureRelier\}/.test(x)), `P7 l’app branche les DEUX feuilles (${feuilles.length}) sur la cible lue et les règles`);
  const css = fs.readFileSync(path.join(SRC, 'natif/relier-facile.css'), 'utf8');
  dit(/\.n-fr-voir-tout\s*\{[^}]*min-height:\s*44px/.test(css), 'P7 « Voir tout » : cible de 44 px');
  return { ok, ko };
}

(async () => {
  const mutation = process.argv.includes('--mutation');
  const r = await lancer(path.join(R, 'src'));
  console.log(`\n${r.ok} ✅  ${r.ko} ❌`);
  if (r.ko) process.exit(1);
  if (!mutation) return;
  let tues = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTS)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'relier-proches-'));
    try {
      fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true });
      const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(de)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); process.exitCode = 1; continue; }
      fs.writeFileSync(p, s.replace(de, vers));
      const m = await lancer(path.join(d, 'src'), false);
      if (m.ko) { tues++; console.log(`✅ mutation « ${nom} » : rouge (${m.ko})`); } else { console.log(`❌ mutation « ${nom} » : reste verte`); process.exitCode = 1; }
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  console.log(`${tues}/${Object.keys(MUTS).length} mutations tuées`);
})().catch((e) => { console.error(e); process.exit(1); });
