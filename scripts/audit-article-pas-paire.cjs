// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ARTICLE », JAMAIS « PAIRE » (11 déc., lot article-pas-paire)
//  Julien, mot pour mot : « Et dit article pas paires. » Partout où VRM PARLE au
//  vendeur, on dit « article(s) », Sneakers compris (§2.11 : l'objet central est
//  l'ARTICLE). Le lot vocabulaire-article (11-26 nov.) avait posé deux formes
//  (« paire » pour Sneakers, « article » sinon) : la forme « article » est désormais
//  rendue pour TOUS (`motsArticle`, `phraseVendeur`, la variante `.art` de t(),
//  `pourSonMot` de « Quoi de neuf »).
//  On juge ce qui est RENDU, jamais l'orthographe d'un fichier :
//   L  t() EXÉCUTÉ, dans les cinq langues, sur CHAQUE clé (pluriels 1 et 2), en
//      vendeur Sneakers ET sans source : aucun « paire(s) » / « pair(s) » / « par(es) »
//      / « paio·paia » / « Paar(e) » hors la liste FERMÉE `EXCEPTIONS` (raison écrite) ;
//   M  le vocabulaire : `motsVendeur()`, `motArticle`, `motsArticle('sneakers')`,
//      `phraseVendeur` disent « article » pour un vendeur Sneakers ;
//   N  « Quoi de neuf » : aucune nouveauté montrée à un vendeur Sneakers ne dit « paire » ;
//   S  les textes en dur de src/ et api/ (relevé @babel/parser d'audit-vocabulaire-article,
//      exécuté avec `VOCAB_TOUT`) : aucun texte gardé par « sneakers » ne dit plus « paire » ;
//   W  le serveur (`motsServeur`, `motsCourants`) dit « article » au propriétaire Sneakers.
//  `--prouve` : chaque mutation (la variante `.art` rebranchée sur Sneakers, `motsArticle`
//  rendu à l'ancienne, une valeur remise à « paire ») doit rendre l'audit ROUGE.
//  L'extension n'est PAS jugée ici (sa version est livrée par un autre lot) : la liste
//  de ses chaînes est dans docs/passation/2026-12-11-article-pas-paire.md.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// (18 déc., B6) Le choix de la langue est caché au lancement (src/i18n/index.js `choixLangueOuvert`) : ce contrôle juge les
// cinq langues, il ouvre le crochet de banc (le verrou lui-même : scripts/audit-langue-lancement.cjs).
globalThis.__vrmBancLangues = true;
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

// Le mot « paire » dans chaque langue (au sens « une paire de chaussures »). Bornes Unicode : « París »,
// « paró » ne sont pas « par ».
const B = '(?<![\\p{L}\\p{N}_])', F = '(?![\\p{L}\\p{N}_])';
const PAIR = {
  fr: new RegExp(B + '[Pp]aires?' + F, 'u'),
  en: new RegExp(B + '[Pp]airs?' + F, 'u'),
  es: new RegExp(B + '[Pp]ar(?:es)?' + F, 'u'),
  it: new RegExp(B + '[Pp]ai[oa]' + F, 'u'),
  de: new RegExp(B + 'Paar(?:e|en|es|s)?' + F, 'u'),
};
// La liste FERMÉE de ce qui garde le mot sans dire « une paire », avec sa raison : [langue, motif, raison].
const EXCEPTIONS = [
  ['*', /\{[^{}]*\}/g, 'une variable (« {par} ») : un nom de code, jamais affiché'],
  ['es', /«\s?Créé par vrm\.center\s?»/g, 'la mention imprimée telle quelle sur les étiquettes (« Créé par vrm.center », français voulu)'],
  ['es', /\bun par de\b/gi, '« un par de » = « quelques », pas une paire'],
  ['de', /\bein paar\b/gi, '« ein paar » = « quelques », pas une paire'],
];
const estPaire = (l, x) => {
  let v = String(x);
  for (const [lg, re] of EXCEPTIONS) if (lg === '*' || lg === l) v = v.replace(re, ' ');
  return PAIR[l].test(v);
};

async function verifier(racine, { muet = false } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det, null, 1)).slice(0, process.env.ARTICLE_LONG ? 200000 : 3000) : ''}`); };
  const imp = (p) => import(pathToFileURL(path.join(racine, p)).href);

  // ── M : le vocabulaire ──
  const PV = await imp('src/profilVendeur.js');
  // Comme l'app (src/App.jsx) : le MOT est celui de tous, le vrai profil ne sert qu'aux fonctions Sneakers.
  PV.poserSourceVend(() => PV.MOT_DE_TOUS);
  PV.poserSourceVendReel(() => 'sneakers');
  const m = PV.motsVendeur();
  dit(PV.vendReel() === 'sneakers' && m.nom === 'article' && m.ce === 'cet article' && m.Aucune === 'Aucun article', 'M1 vendeur Sneakers : `motsVendeur()` dit « article » (« cet article », « Aucun article »)', m);
  dit(PV.motArticle(3) === '3 articles' && PV.motsArticle(PV.MOT_DE_TOUS).nom === 'article', 'M2 `motArticle(3)` = « 3 articles » pour un vendeur Sneakers (fonctions Sneakers gardées par `vendReel`)');
  {
    const app = require('./_source-app.cjs').sourceApp(racine);
    dit(app.includes('poserSourceVend(() => MOT_DE_TOUS);') && app.includes('poserSourceVendReel(() => vendActuel());'), 'M6 l’app pose le mot de tous (`MOT_DE_TOUS`) et garde le vrai profil pour les fonctions (`vendReel`)');
  }
  const ph = Object.keys(PV.PHRASES_ARTICLE).map((k) => PV.phraseVendeur(k)).filter((x) => estPaire('fr', x));
  dit(!ph.length, 'M3 `phraseVendeur` (aide du « ? ») : chaque phrase sort en « article » pour un vendeur Sneakers', ph);
  // L'aide du « ? » (aideEcrans, aideEtapes, fiches) telle qu'AideEcranFeuille la rend : pourVendeur(phraseVendeur(x)).
  {
    const AF = await imp('src/aideFiches.js'), AE = await imp('src/aideEcrans.js'), AT = await imp('src/aideEtapes.js');
    const textes = [];
    const w = (x) => { if (typeof x === 'string') textes.push(x); else if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === 'object') Object.values(x).forEach(w); };
    w(AE.AIDE_ECRANS); w(AE.ARTICLES_AIDE); w(AT.ETAPES_ECRANS);
    const restes = textes.map((x) => AF.pourVendeur(PV.phraseVendeur(x), 'sneakers')).filter((x) => estPaire('fr', x));
    const fiches = AF.fichesPour({ vend: 'sneakers' }).flatMap((f) => [f.q, ...f.etapes]).map((x) => AF.pourVendeur(x, 'sneakers')).filter((x) => estPaire('fr', x));
    dit(textes.length > 100 && !restes.length && !fiches.length, `M5 l'aide du « ? » rendue à un vendeur Sneakers (${textes.length} phrases + fiches) ne dit pas « paire »`, [...restes, ...fiches]);
  }
  const tousMots = Object.values(PV.motsVendeur()).filter((x) => estPaire('fr', x));
  dit(!tousMots.length, 'M4 aucune forme rendue par `motsArticle` ne dit « paire »', tousMots);

  // ── L : t() exécuté, cinq langues, chaque clé ──
  const I = await imp('src/i18n/index.js');
  const FR = (await imp('src/i18n/langues/fr.js')).default;
  const FRA = (await imp('src/i18n/langues/fr-accueil.js')).default;
  I.ajouterSourceApp(FR);
  const cles = {
    fr: Object.keys({ ...FRA, ...FR }),
  };
  for (const l of ['en', 'es', 'it', 'de']) cles[l] = Object.keys({ ...(await imp(`src/i18n/langues/${l}-accueil.js`)).default, ...(await imp(`src/i18n/langues/${l}.js`)).default });
  const rendus = (k) => { const out = []; for (const n of [1, 2]) { try { out.push(String(I.t(k, { n }))); } catch (_) { /* une clé à variables */ } } return out; };
  const dits = [];
  let nCles = 0;
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    if (!(await I.appliquerLangue(l))) { dit(false, `L0 la langue ${l} se charge`); continue; }
    const toutes = [...new Set([...cles.fr, ...cles[l]])];
    for (const source of [() => true, null]) {   // vendeur Sneakers (la source posée par l'app), puis sans source (banc)
      I.poserVarianteArticle(source ? () => false : null);
      for (const k of toutes) {
        nCles++;
        const r = rendus(k).filter((x) => estPaire(l, x));
        if (r.length) dits.push(`${l}:${k} → ${r[r.length - 1].slice(0, 140)}`);
      }
    }
  }
  I.poserVarianteArticle(null); await I.appliquerLangue('fr');
  const distincts = [...new Set(dits)];
  dit(nCles > 20000 && !distincts.length, `L1 t() exécuté sur ${nCles} rendus (5 langues, Sneakers et sans source) : aucun ne dit « paire » / « pair » / « par » / « paio » / « Paar »`, distincts);

  // ── L2 (24 déc., coordinateur : « “Où est-elle ?” sous-entend une paire ») le bouton « Où est… » de l'île d'une vente et de la
  //    fiche nomme l'ARTICLE dans les cinq langues ; aucun texte ne dit « Où est-elle ? » / « Wo ist sie? » (un pronom de la paire).
  const MOT_OU = { fr: /l[’']article/, en: /\bitem\b/, es: /\bartículo\b/, it: /l[’']articolo/, de: /\bArtikel\b/ };
  const ouMal = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    if (!(await I.appliquerLangue(l))) continue;
    for (const k of ['oe.bouton', 'vsc.ou']) { const v = String(I.t(k)); if (!MOT_OU[l].test(v)) ouMal.push(`${l}:${k} → ${v}`); }
    for (const k of [...new Set([...cles.fr, ...cles[l]])]) { for (const v of rendus(k)) if (/Où est-elle|\bWo ist sie\b/.test(v)) ouMal.push(`${l}:${k} → ${v.slice(0, 80)}`); }
  }
  await I.appliquerLangue('fr');
  dit(!ouMal.length, 'L2 « Où est l’article ? » : le bouton de l’île et de la fiche nomme l’article (5 langues), jamais « Où est-elle ? »', ouMal);

  // ── N : « Quoi de neuf » ──
  const N = await imp('src/nouveautes.js');
  const ctx = { inscritLe: '2020-01-01', mode: 'complet', proprietaire: true, pro: true };
  const sn = N.nouveautesDuCompte({ ...ctx, vend: 'sneakers', categories: ['sneakers'] });
  const nd = sn.filter((n) => estPaire('fr', n.titre) || estPaire('fr', n.phrase || '')).map((n) => `${n.id} : ${n.titre} — ${n.phrase || ''}`);
  dit(sn.length > 100 && !nd.length, `N1 « Quoi de neuf » d'un vendeur Sneakers : aucune des ${sn.length} nouveautés ne dit « paire »`, nd);

  // ── W : le serveur ──
  const MS = await imp('api/_lib/mots-vendeur.js');
  const w = MS.motsServeur({ choix: 'sneakers' }, 'julien', { VRM_OWNER_UID: 'julien' });
  dit(w.nom === 'article' && MS.motsCourants().nom === 'article', 'W1 serveur (notifications, e-mails, Ma semaine) : « article » au propriétaire Sneakers et sans requête', w.nom);

  // ── S : les textes en dur (relevé d'audit-vocabulaire-article) ──
  // Les textes « paire » encore dans le code sont ceux de sa liste PERMIS (formes jamais rendues, mots-clés,
  // confirmations) ou des clés à deux formes (DEUX, la forme rendue est jugée en L1). Un texte GARDÉ par
  // « sneakers » (montré au vendeur Sneakers) ou HORS liste est rouge, sauf `S_PERMIS` (raison écrite).
  if (!process.env.ARTICLE_SANS_S) {
    const S_PERMIS = [
      ['src/ConfigurationDepart.jsx', /^paire$/, 'valeur de CODE (`data-configuration-mot`, comparée par deux bancs), jamais affichée : la note affichée ne dit plus « paire »'],
    ];
    const r = cp.spawnSync(process.execPath, [path.join(racine, 'scripts/audit-vocabulaire-article.cjs'), '--releve'], { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 26 });
    const lignes = String(r.stdout || '').split('\n');
    const lu = lignes.includes('RELEVE-FIN');
    const mauvais = lignes.filter((x) => /^(GARDE|HORS|ERREUR) /.test(x)).filter((x) => {
      const m = x.match(/^\w+ ([^:]+):\d+ ([^\t]*)/);
      return !(m && S_PERMIS.some(([f, re]) => f === m[1] && re.test(m[2].trim())));
    }).map((x) => x.split('\t')[0]);
    dit(lu && !mauvais.length, `S1 textes en dur de src/, api/ : aucun « paire » montré au vendeur Sneakers (relevé ${lu ? 'lu' : 'ILLISIBLE'})`, mauvais.length ? mauvais : (lu ? undefined : String(r.stderr || r.stdout).slice(-800)));
  }
  return ko;
}

// ── Mutations : chacune doit rendre l'audit rouge ──
const MUTATIONS = [
  ['la variante `.art` rebranchée sur « hors Sneakers »', 'src/i18n/index.js', (s) => s.replace("  // `poserVarianteArticle` reste (l'app la pose) mais ne choisit plus rien. Garde : audit-article-pas-paire.\n", "  if (!horsSneakers || horsSneakers() !== true) return null;\n")],
  ['l’app repose le mot du vrai profil', 'src/App.jsx', (s) => s.replace('poserSourceVend(() => MOT_DE_TOUS);', 'poserSourceVend(() => vendActuel());')],
  ['« Où est-elle ? » remis sur le bouton de l’île', 'src/i18n/langues/fr/journee-verre.js', (s) => s.replace('"oe.bouton": "Où est l’article ?"', '"oe.bouton": "Où est-elle ?"')],
  ['une valeur anglaise remise à « pair »', 'src/i18n/langues/en/clotureSimple.js', (s) => s.replace('"one": "{n} item",', '"one": "{n} pair",')],
  ['une nouveauté remise à « paire »', 'src/nouveautes.js', (s) => s.replace("  if (!n || (!n.titreArt && !n.phraseArt)) return n;", "  if (!n || vend === 'sneakers' || (!n.titreArt && !n.phraseArt)) return n;")],
];
async function prouver() {
  let rate = 0;
  for (const [quoi, f, mut] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'article-mut-'));
    cp.execSync(`git ls-files -z src api scripts/audit-vocabulaire-article.cjs scripts/audit-article-pas-paire.cjs package.json | xargs -0 -I{} cp --parents {} ${d}`, { cwd: RACINE, shell: '/bin/bash' });
    // les fichiers modifiés et non commités suivent (cp --parents copie l'arbre de travail)
    fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules'));
    const p = path.join(d, f), s = fs.readFileSync(p, 'utf8'), s2 = mut(s);
    if (s2 === s) { console.log(`KO  mutation « ${quoi} » : le motif n'est plus là`); rate++; continue; }
    fs.writeFileSync(p, s2);
    const r = cp.spawnSync(process.execPath, [path.join(d, 'scripts/audit-article-pas-paire.cjs')].concat([]), { cwd: d, encoding: 'utf8', env: { ...process.env, ARTICLE_SANS_S: '1' } });
    const rouge = r.status !== 0;
    console.log(`${rouge ? 'OK  ' : 'KO  '}mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
    if (!rouge) rate++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  return rate;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    // l'audit lui-même doit être présent dans la copie
    const ko = await prouver();
    console.log(ko ? `❌ audit-article-pas-paire --prouve : ${ko} mutation(s) restée(s) verte(s)` : '✅ audit-article-pas-paire --prouve : chaque mutation rend l’audit rouge');
    process.exit(ko ? 1 : 0);
  }
  const ko = await verifier(RACINE);
  console.log(ko ? `❌ audit-article-pas-paire : ${ko} contrôle(s) rouge(s)` : '✅ audit-article-pas-paire : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
