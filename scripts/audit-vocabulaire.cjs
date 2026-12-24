// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT « MÊME ACTION = MÊME MOT, PARTOUT » (23 déc. 2026, parametres-coherence)
// Julien : « que tout soit cohérent, des fois ce n'est pas cohérent ». La TABLE ci-dessous (`ACTIONS`) dit, pour chaque geste
// courant, LE mot retenu (la clé `verbe.*` ou une clé témoin), son icône (ICON_PATHS) et sa forme de bouton (CLAUDE.md §7).
// Contrôles, sur les cinq dictionnaires (src/i18n/langues/<l>.js, la valeur EFFECTIVE après fusion) :
//   V1 chaque clé dont le français est EXACTEMENT le mot d'une action (« Imprimer », « Tout voir »…) porte, dans chaque langue,
//      la même valeur que la clé témoin de cette action (même geste = même mot, en anglais comme en français) ;
//   V2 aucun libellé français n'est un SYNONYME refusé d'une action (« Voir tout », « Rafraîchir », « Éditer », « Associer »,
//      « Publier aussi »…), ni en entier ni en tête de libellé ;
//   V3 chaque clé dite « même geste » d'une action (`memes`) a la valeur de la clé témoin, dans chaque langue ;
//   (« Annuler », « Effacer », « Régler » : `aligner: false`, voir plus bas.)
//   V4 chaque icône de la table existe dans ICON_PATHS (src/App.jsx).
// `--corriger` : réécrit les valeurs divergentes (V1, V3) sur la clé témoin, langue par langue (lecture → écriture texte).
// `--prouve`  : mutations (un synonyme remis, une traduction qui diverge) ⇒ l'audit doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
globalThis.__vrmBancLangues = true;
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = process.env.VOC_RACINE || path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// LA TABLE : action → clé témoin (le mot retenu), icône, forme de bouton, synonymes refusés (français), clés « même geste ».
const ACTIONS = [
  { action: 'Tout voir', temoin: 'verbe.toutVoir', icone: 'chevron', forme: 'sb-lien', refuses: ['Voir tout'] },
  { action: 'Imprimer', temoin: 'verbe.imprimer', icone: 'printer', forme: 'sb-touche (sb-btn-plein si geste du jour)', refuses: [] },
  { action: 'Relier', temoin: 'verbe.relier', icone: 'relier', forme: 'sb-touche', refuses: ['Associer', 'Lier'], memes: ['stock.associer'] },
  { action: 'Modifier', temoin: 'verbe.modifier', icone: 'pencil', forme: 'sb-touche', refuses: ['Éditer'] },
  { action: 'Supprimer (irréversible, confirmé)', temoin: 'verbe.supprimer', icone: 'trash', forme: 'sb-touche', refuses: [] },
  { action: 'Effacer (un champ, un filtre)', temoin: 'verbe.effacer', aligner: false, icone: 'close', forme: 'sb-lien', refuses: [] },
  { action: 'Annuler (abandonner un choix)', temoin: 'verbe.annuler', aligner: false, icone: null, forme: 'sb-lien', refuses: [] },
  { action: 'Fermer (une feuille sans choix)', temoin: 'verbe.fermer', icone: 'close', forme: 'sb-rond', refuses: [] },
  { action: 'Réessayer (après un échec)', temoin: 'verbe.reessayer', icone: 'sync', forme: 'sb-touche', refuses: [] },
  { action: 'Enregistrer', temoin: 'verbe.enregistrer', icone: 'save', forme: 'sb-touche', refuses: [] },
  { action: 'Actualiser (relire maintenant)', temoin: 'plateformes.actualiser', icone: 'sync', forme: 'sb-rond', refuses: ['Rafraîchir'], memes: ['td.rafraichir'] },
  { action: 'Publier ailleurs', temoin: 'v4a.publierAilleurs', icone: 'sites', forme: 'sb-touche', refuses: ['Publier aussi', 'Publier aussi ailleurs', 'Publier ailleurs…'],
    memes: ['rhs.stock.ailleurs', 'pdo.aussi', 'annonces.publierAussiAilleurs', 'egalite.action.partout'] },
  { action: 'Republier', temoin: 'v4a.republier', icone: 'sync', forme: 'sb-touche', refuses: [] },
  { action: 'Baisser le prix', temoin: 'fd.baisser.plein', icone: 'chevronBas', forme: 'sb-touche', refuses: [] },
  { action: 'Régler (les réglages d’une chose)', temoin: 'acc.regler', aligner: false, icone: 'curseurs', forme: 'rangée à chevron', refuses: ['Configurer'] },
];
// Les notions : un seul mot à l'écran (la règle « article » a son propre audit : audit-article-pas-paire).
const NOTIONS = [
  { notion: 'le prix sous lequel rien ne part seul', mot: 'prix mini', refuses: [/^Prix minimum\b/] },
  // « Réglages → … » reste juste pour un écran d'Apple (iPhone, Mac, iCloud, Orion) ; l'écran de VRM se nomme « Paramètres ».
  { notion: 'l’écran des réglages de l’app', mot: 'Paramètres', refuses: [/\bRéglages ?[→›] ?(Abonnement|Mise en ligne|Notifications|Automatismes|Apparence|Mon compte|Compte|Prix|Connexions|Aide|Données)\b/] },
  // (23 déc., coordinateur — audit qualité) L'écran des automatisations s'appelle « Automatisations » partout (app, /tarifs, aide,
  // extension, eBay) : « Automatismes » ne revient dans AUCUN texte visible. Le même mot dans les 5 langues (celui de l'extension).
  { notion: 'ce qui part seul (l’écran et chaque réglage)', mot: 'Automatisations', refuses: [/\b[Aa]utomatismes?\b/],
    parLangue: { es: /\b[Aa]utomatismos?\b/, it: /\b[Aa]utomatism[io]\b/, de: /\bAutomatik(en)?\b(?!modus)/ } },
];
// Des clés dont le français est le mot d'une action mais qui disent AUTRE chose (un état, un titre) : jamais alignées.
const HORS_TABLE = new Set([
  'na.rb.recommencer',   // « Recommencer » un article (repartir de zéro), pas réessayer
]);

// Le dictionnaire d'une langue = TOUS ses morceaux (le corps <l>.js, l'accueil, le reste, et les sections chargées par leur écran,
// ex. offresV3.js importé par src/abonnement/OffresV3.jsx) : le corps d'abord, puis chaque fichier, sans écraser une clé déjà lue.
async function lireDico(racine, l) {
  const d = {};
  for (const f of fichiersLangue(racine, l)) {
    let m = null; try { m = (await import(pathToFileURL(f).href)).default; } catch (_) { m = null; }
    if (!m || typeof m !== 'object') continue;
    for (const [k, v] of Object.entries(m)) if (d[k] === undefined && (typeof v === 'string' || (v && typeof v === 'object' && typeof v.other === 'string'))) d[k] = v;
  }
  return d;
}
const texte = (v) => (typeof v === 'string' ? v : null);

function fichiersLangue(racine, l) {
  const d = path.join(racine, 'src/i18n/langues');
  const out = [path.join(d, l + '.js')];
  for (const f of fs.readdirSync(d)) if (f.startsWith(l + '-') && f.endsWith('.js')) out.push(path.join(d, f));
  const sd = path.join(d, l);
  if (fs.existsSync(sd)) for (const f of fs.readdirSync(sd)) if (f.endsWith('.js')) out.push(path.join(sd, f));
  return out;
}
function reecrire(racine, l, cle, valeur) {
  const re = new RegExp('^(\\s*)' + JSON.stringify(cle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"', 'gm');
  let n = 0;
  for (const f of fichiersLangue(racine, l)) {
    const s = fs.readFileSync(f, 'utf8');
    const t = s.replace(re, (m, a, b) => { n++; return a + JSON.stringify(cle) + b + JSON.stringify(valeur); });
    if (t !== s) fs.writeFileSync(f, t);
  }
  return n;
}

async function juger(racine, { corriger = false } = {}) {
  const D = {}; for (const l of LANGUES) D[l] = await lireDico(racine, l);
  const fr = D.fr; const ko = []; let ok = 0;
  const dit = (bon, quoi) => { if (bon) ok++; else ko.push(quoi); };
  const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
  const corrections = [];
  for (const a of ACTIONS) {
    const mot = texte(fr[a.temoin]);
    dit(!!mot, `V0 la clé témoin « ${a.temoin} » existe en français (${a.action})`);
    if (!mot) continue;
    // V1 : les clés au mot exact ; V3 : les clés « même geste ». `aligner: false` : le mot français couvre deux gestes que les
    // autres langues séparent à raison (« Annuler » = Cancel OU Undo, « Effacer » = Clear OU Delete, « Régler » = Adjust OU
    // Resolve OU Pay) : seules ses clés « même geste » sont alignées, jamais toutes celles au même mot.
    const cles = new Set(a.aligner === false ? [] : Object.keys(fr).filter((k) => texte(fr[k]) === mot && !HORS_TABLE.has(k)));
    for (const k of a.memes || []) cles.add(k);
    for (const k of cles) {
      if (k === a.temoin) continue;
      for (const l of LANGUES) {
        const v = texte(D[l][k]), w = texte(D[l][a.temoin]);
        if (v == null || w == null) continue;
        if (v !== w) { if (corriger) { corrections.push([l, k, w]); } dit(corriger, `V1 ${l} « ${k} » = « ${v} » au lieu de « ${w} » (${a.action})`); }
        else ok++;
      }
    }
    // V2 : aucun synonyme refusé en français (entier, ou en tête suivi d'un espace).
    for (const s of a.refuses || []) {
      const hors = Object.keys(fr).filter((k) => { const v = texte(fr[k]); return v && !HORS_TABLE.has(k) && !(a.memes || []).includes(k) && (v === s || v.startsWith(s + ' ')); });
      dit(!hors.length, `V2 aucun « ${s} » en français (dire « ${mot} ») : ${hors.slice(0, 6).join(', ')}`);
    }
    if (a.icone) dit(new RegExp('\\n\\s+' + a.icone + ':\\s*<').test(app), `V4 l'icône « ${a.icone} » existe (${a.action})`);
  }
  for (const n of NOTIONS) for (const re of n.refuses) {
    const hors = Object.keys(fr).filter((k) => { const v = texte(fr[k]); return v && re.test(v); });
    dit(!hors.length, `V2 notion « ${n.notion} » : dire « ${n.mot} » (${hors.slice(0, 6).join(', ')})`);
  }
  for (const n of NOTIONS) for (const [l, re] of Object.entries(n.parLangue || {})) {
    const d = D[l] || {};
    const hors = Object.keys(d).filter((k) => { const v = texte(d[k]); return v && re.test(v); });
    dit(!hors.length, `V2 notion « ${n.notion} » en ${l} : un seul mot (${hors.slice(0, 6).join(', ')})`);
  }
  // V5 — les textes VISIBLES écrits hors des dictionnaires : chaînes du code (src/, api/_lib/, commentaires retirés) et pages d'aide.
  for (const n of NOTIONS.filter((x) => x.parLangue)) {
    const re = n.refuses[0], hors = [];
    const fichiers = [];
    const parcourir = (d) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; } for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/i18n|node_modules/.test(e.name)) parcourir(p); } else if (/\.(jsx?|html)$/.test(e.name)) fichiers.push(p); } };
    parcourir(path.join(racine, 'src')); parcourir(path.join(racine, 'api', '_lib')); parcourir(path.join(racine, 'public', 'aide'));
    for (const f of fichiers) {
      let t = fs.readFileSync(f, 'utf8');
      if (/\.html$/.test(f)) { t = t.replace(/<[^>]+>/g, ' '); if (re.test(t)) hors.push(path.relative(racine, f)); continue; }
      t = t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
      for (const m of t.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.){2,300}?)\1/g)) if (/\s/.test(m[2]) || /^[A-ZÀ-Ü]/.test(m[2])) { if (re.test(m[2]) && !/^[a-z0-9_./-]+$/.test(m[2])) { hors.push(path.relative(racine, f) + ' : ' + m[2].slice(0, 60)); break; } }
    }
    dit(!hors.length, `V5 notion « ${n.notion} » : aucun texte visible du code ni des pages d'aide ne dit l'ancien mot (${hors.slice(0, 6).join(' | ')})`);
  }
  if (corriger) for (const [l, k, w] of corrections) reecrire(racine, l, k, w);
  return { ok, ko, corrections };
}

(async () => {
  const arg = process.argv.slice(2);
  if (arg.includes('--table')) { for (const a of ACTIONS) console.log(`${a.action} | ${a.temoin} | ${a.icone || '—'} | ${a.forme} | refusés : ${(a.refuses || []).join(', ') || '—'}`); return; }
  if (arg.includes('--prouve')) {
    const MUT = [
      ['fr', 'compta.voirTout', 'Voir tout'],
      ['en', 'stock.associer', 'Associate'],
      ['fr', 'pdo.aussi', 'Publier aussi'],
      ['fr', 'ap.mini.titre', 'Prix minimum accepté'],
      ['fr', 'o3.faq.r1', 'Oui, dans Réglages → Abonnement.'],
      ['fr', 'auto.titre', 'Automatismes'],
      ['es', 'auto.titre', 'Automatismos'],
    ];
    let rouges = 0;
    for (const [l, k, v] of MUT) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voc-'));
      fs.cpSync(path.join(RACINE, 'src/i18n'), path.join(tmp, 'src/i18n'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true }); fs.copyFileSync(path.join(RACINE, 'src/App.jsx'), path.join(tmp, 'src/App.jsx'));
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      reecrire(tmp, l, k, v);
      const r = await juger(tmp);
      const rouge = r.ko.length > 0; if (rouge) rouges++;
      console.log(`${rouge ? 'OK  ' : 'KO  '}mutation ${l} ${k} = « ${v} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne voit rien)'}`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  const r = await juger(RACINE, { corriger: arg.includes('--corriger') });
  for (const q of r.ko) console.log('KO  ' + q);
  if (r.corrections.length) console.log(`${r.corrections.length} valeurs réécrites sur leur clé témoin.`);
  console.log(`\naudit-vocabulaire : ${r.ok} OK, ${r.ko.length} KO`);
  process.exit(r.ko.length ? 1 : 0);
})();
