// ════════════════════════════════════════════════════════════════════════════
//  UN ACHAT RELIÉ RESTE RELIÉ (src/gardeLiens.js) — EXÉCUTÉ (1er déc. 2026)
//
//  Julien : « je veux que quand on relie les achats ça soit bien enregistré ».
//  Récit : docs/passation/2026-12-01-relier-achats-enregistre.md.
//  On exécute le VRAI module (import dynamique) :
//   · une carte d'écran PÉRIMÉE (sans le lien) ne retire pas le lien courant ;
//     une carte qui porte un AUTRE achat sur la ligne ne le remplace pas ;
//   · une ligne DÉCLARÉE (« Délier », prix tapé, autre achat) change comme voulu ;
//   · une fiche reprise par une autre (`repriseDe`) emporte son lien ;
//   · ce qui n'est pas un lien ne bouge pas (même objet rendu) ;
//  et dans le code (lecture du texte) :
//   · `save` garde les liens d'une carte d'écran contre le navigateur ET contre la
//     sauvegarde en attente qu'elle remplace ; le geste annulable écrit `frais` ;
//   · le geste annulable part de la sauvegarde EN ATTENTE de sa clé ;
//   · une sauvegarde des ventes réveille les autres écrans (`_clesRelues`) ;
//   · `updatePair` n'efface pas une fiche qui porte un achat relié ;
//   · les gestes qui délient EXPRÈS le déclarent (`lienVoulu`).
//  `--prouve` : chaque mutation de la règle doit rendre au moins un rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { pathToFileURL } = require('node:url');
const racine = path.join(__dirname, '..');
const SRC = path.join(racine, 'src', 'gardeLiens.js');
const APP = path.join(racine, 'src', 'App.jsx');
const COMPTA = path.join(racine, 'src', 'ecrans', 'Comptabilite.jsx');

async function juger({ module: fichier, app, compta }, bavard) {
  const M = await import(pathToFileURL(fichier).href + '?t=' + Date.now() + Math.random());
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
  const lien = (tx) => ({ buyFromId: tx, buyPrice: '24,00', buyFrom: { title: 'Achat inventé', price: 24 } });
  const courant = { 96100001: { ...lien('91100001') }, 96100002: { ...lien('91100002'), numero: '7' }, 96100003: { buyPrice: '12' } };
  // 1. Carte périmée : la ligne n'existe pas, ou existe sans le lien.
  { const r = M.garderLiens(courant, { 96100002: { numero: '7' }, 96100003: { buyPrice: '12' }, 96199999: { numero: '19' } });
    dit(r.v['96100001'] && r.v['96100001'].buyFromId === '91100001', 'une carte périmée SANS la ligne : le lien revient', JSON.stringify(r.v));
    dit(r.v['96100002'] && r.v['96100002'].buyFromId === '91100002' && r.v['96100002'].numero === '7' && r.v['96100002'].buyPrice === '24,00', 'une carte périmée avec la ligne sans le lien : le lien revient, le reste de la ligne gardé', JSON.stringify(r.v['96100002']));
    dit(r.v['96199999'] && r.v['96199999'].numero === '19', 'ce que la carte apporte (un N° neuf) reste', JSON.stringify(r.v)); }
  // 2. Un AUTRE achat sur la ligne (carte d'avant un « Changer d'achat ») : le courant reste.
  { const r = M.garderLiens(courant, { ...courant, 96100001: lien('91100099') });
    dit(r.v['96100001'].buyFromId === '91100001', 'une carte qui porte un autre achat ne remplace pas le lien courant', JSON.stringify(r.v['96100001'])); }
  // 3. Déclaré : « Délier » et « prix tapé » passent.
  { const r = M.garderLiens(courant, { 96100002: { numero: '7', buyPrice: '30' }, 96100003: { buyPrice: '12' } }, new Set(['96100001', '96100002']));
    dit(!r.v['96100001'] && !r.v['96100002'].buyFromId && r.v['96100002'].buyPrice === '30', 'une ligne déclarée change comme voulu (délier, prix tapé)', JSON.stringify(r.v)); }
  // 4. Reprise : l'ancienne fiche part avec son lien (la nouvelle le porte).
  { const r = M.garderLiens({ a: { numero: '5', ...lien('91') } }, { b: { numero: '5', repriseDe: 'a', ...lien('91') } });
    dit(!r.v.a && r.gardes.length === 0, 'une fiche reprise (`repriseDe`) emporte son lien', JSON.stringify(r.v)); }
  // 5. Rien à garder : le même objet.
  { const v = { ...courant }; const r = M.garderLiens(courant, v);
    dit(r.v === v && r.gardes.length === 0, 'rien à garder : la carte passe telle quelle'); }
  { const r = M.garderLiens(undefined, { x: 1 });
    dit(r.v && r.v.x === 1, 'pas de valeur courante (lecture absente) : rien n\'est inventé'); }

  // Le code (texte, sans commentaires).
  const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const A = sans(app), C = sans(compta);
  const save = (/const save = \(k,v,quand\) => \{[\s\S]*?\n\};/.exec(A) || [''])[0];
  dit(/G\.garderEnAttente\(k, _saveEnAttente\[k\], v\)/.test(save) && /garderEnAttente: \(k, enAttente, v\) => garderLiensSauvegarde\(k, enAttente, v\)/.test(A), 'save : une carte d\'écran qui remplace une sauvegarde en attente en garde les liens');
  dit(/if \(G\) r\.v = G\.ecrire\(k, r\.v\);/.test(save) && /!_saveFrais\[k\][^\n]*CLES_LIENS_ACHAT\.includes\(k\)[^\n]*localStorage\.getItem\(k\)[^\n]*garderLiensSauvegarde/.test(A), 'save : une carte d\'écran garde les liens du navigateur à l\'écriture');
  dit(/const modifierCle = fabriquerModifierCle\(\{ lire: chargerPublie, save \}\)/.test(A) && /save\(k, v, FRAIS\)/.test(sans(fs.readFileSync(path.join(path.dirname(APP), 'modifierCle.js'), 'utf8'))) && /export const FRAIS = Object\.freeze\(\{ frais: true \}\)/.test(fs.readFileSync(path.join(path.dirname(APP), 'modifierCle.js'), 'utf8')), 'modifierCle (valeur en attente) écrit « frais » : la garde ne s\'y pose pas');
  dit(/k === 'vinted_sale_overrides'[^\n]*_clesRelues\.get\(k\)/.test(save), 'save : les lignes des ventes réveillent les autres écrans');
  const ecrivain = (/const _ecrivainVrm = creerEcrivainLocal\(\{[\s\S]*?\n\}\);/.exec(A) || [''])[0];
  dit(/sauver: \(k, v, quand\) => (?:\{ )?saveFrais\(k, v, quand\)/.test(ecrivain) && /frais = !!\(quand && quand\.frais\)/.test(save) && /const saveFrais = [^\n]*frais: true/.test(A), 'le geste annulable écrit sur la valeur courante (`saveFrais`)');
  dit(/_saveTimers\[k\][^\n]*_saveEnAttente[^\n]*_saveProprio\[k\] === AUTH\.user\?\.id\)[^\n]*return/.test(ecrivain), 'le geste annulable part de la sauvegarde EN ATTENTE de sa clé — de CE vendeur seulement');
  const up = (/const updatePair = \(item, patch\) => \{[\s\S]*?\n  \};/.exec(C) || [''])[0];
  dit(/lienVoulu\('vinted_annonce_numeros'/.test(up) && /emptyLien &&/.test(up), 'updatePair : déclare un lien changé, n\'efface jamais une fiche reliée');
  const so = (/const setSaleOverride = \(tid, patch\) => \{[\s\S]*?\n  \};/.exec(C) || [''])[0];
  dit(/lienVoulu\('vinted_sale_overrides'/.test(so), 'setSaleOverride : déclare un lien changé');
  dit(/if \(patch && \('buyPrice' in patch\) && !\('buyPriceSource' in patch\)\) patch = \{ \.\.\.patch, buyPriceSource: null, buyPriceRecuTx: null \};/.test(so), 'setSaleOverride : un prix écrit sans provenance n’est plus « repris du reçu » (29 déc.)');
  return ko;
}

(async () => {
  const lire = (f) => fs.readFileSync(f, 'utf8');
  const vrai = { module: SRC, app: lire(APP), compta: lire(COMPTA) };
  const ko = await juger(vrai, true);
  if (!process.argv.includes('--prouve')) { console.log(ko ? `\n${ko} rouge(s)` : '\nTout est vert.'); process.exit(ko ? 1 : 0); }
  // Mutations : chacune doit rendre au moins un rouge.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'garde-liens-'));
  const mod = (nom, a, b) => { const t = lire(SRC); if (!t.includes(a)) throw new Error('mutation introuvable : ' + nom); const f = path.join(dir, nom + '.mjs'); fs.writeFileSync(f, t.replace(a, b)); return f; };
  const mutations = [
    ['garde éteinte', { ...vrai, module: mod('eteinte', 'if (!out) out = { ...v };', 'continue; if (!out) out = { ...v };') }],
    ['déclarés ignorés', { ...vrai, module: mod('declares', 'if (!l || exprès.has(String(id))) continue;', 'if (!l) continue;') }],
    ['reprise ignorée', { ...vrai, module: mod('reprise', 'if (n === undefined && reprise(id)) continue;', '') }],
    ['autre achat accepté', { ...vrai, module: mod('autre', 'if (lienDe(n) === l) continue;', 'if (lienDe(n)) continue;') }],
    ['save sans garde à l\'écriture', { ...vrai, app: vrai.app.replace('if (G) r.v = G.ecrire(k, r.v);', '') }],
    ['save sans garde de l\'attente', { ...vrai, app: vrai.app.replace('v = G.garderEnAttente(k, _saveEnAttente[k], v)', 'v = v') }],
    ['geste pas frais', { ...vrai, app: vrai.app.replace('sauver: (k, v, quand) => { saveFrais(k, v, quand);', 'sauver: (k, v, quand) => { save(k, v, quand);') }],
    ['attente d\'un autre vendeur relue', { ...vrai, app: vrai.app.replace(' && _saveProprio[k] && _saveProprio[k] === AUTH.user?.id)', ')') }],
    ['ventes sans réveil', { ...vrai, app: vrai.app.replace("(k === 'vinted_sale_overrides' || k === 'vinted_buyprice_by_num')", "(k === 'vinted_buyprice_by_num')") }],
    ['fiche reliée effacée', { ...vrai, compta: vrai.compta.replace('emptyMp && emptyLien &&', 'emptyMp &&') }],
    ['modifierCle pas frais', { ...vrai, app: vrai.app.replace('const modifierCle = fabriquerModifierCle({ lire: chargerPublie, save });', 'const modifierCle = fabriquerModifierCle({ lire: chargerPublie, save: (k, v) => save(k, v) });') }],
    ['délier non déclaré', { ...vrai, compta: vrai.compta.replace("if (patch && ('buyFromId' in patch)) lienVoulu('vinted_sale_overrides', k);", '') }],
  ];
  let tenues = 0;
  for (const [nom, m] of mutations) { const k = await juger(m, false); console.log((k ? 'OK  mutation rouge : ' : 'KO  mutation NON vue : ') + nom); if (k) tenues++; }
  fs.rmSync(dir, { recursive: true, force: true });
  const fin = ko === 0 && tenues === mutations.length;
  console.log(fin ? `\nTout est vert ; ${tenues}/${mutations.length} mutations rouges.` : `\n${ko} rouge(s) ; ${tenues}/${mutations.length} mutations vues.`);
  process.exit(fin ? 0 : 1);
})();
