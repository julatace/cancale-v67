#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES N° EXISTENT, PAS LA SUGGESTION DE LES ÉCRIRE (11 déc. 2026, décision de Julien)
//  « je ne veux plus que tu proposes de numéros des articles, la numérotation doit être toujours faite par l'app mais on ne
//  doit pas avoir des suggestions pour écrire les numéros, c'est bête » ; « les numéros existent toujours bien sûr mais pas la
//  suggestion de les écrire » ; « je veux plus surtout que ça me suggère des articles déjà vendus ».
//  Récit : docs/passation/2026-12-11-numeros-sans-suggestion.md.
//
//  A. Aucune invitation à écrire un N° ne revient (lu dans le texte recollé de l'app, commentaires retirés) : la carte
//     « N° à écrire » du Stock (`NumerosAEcrire`, `useNumerosAEcrire`, « C'est fait »), la tâche « numeros-nouveaux » de Ma
//     journée, la feuille `NouveauxNumerosHost`, la rangée « Nouveaux N° à écrire » d'Annonces, la carte des N° changés
//     (`blocAEcrire`), la question « As-tu écrit le N° … ? » avant d'imprimer, l'entrée « numeros-a-ecrire » d'À trancher et
//     de la santé des données, la liste `vrm_numeros_a_ecrire` remplie, un N° proposé à la saisie (placeholder, Compléter).
//  B. Les textes visibles qui disaient « écris » / « à écrire » (5 langues pour le français) ne le disent plus.
//  C. Le N° changé : `changementNumeroPresent` ne dit RIEN d'un article vendu, absent ou « pas su » (EXÉCUTÉ).
//  D. L'attribution reste : la numérotation des annonces (bloc <numerotation-passage>, EXÉCUTÉ par `_numerotation-vm.cjs`)
//     donne toujours le N° suivant à une annonce en ligne sans N° (lecture complète) et ne touche pas les autres.
//  M. Mutations : chaque garde-fou est réaffaibli dans une copie du texte ⇒ le contrôle doit tomber rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const { sourceApp, brancher } = require('./_source-app.cjs');
brancher();   // la lecture d'App.jsx rend le texte recollé (Comptabilite vit dans src/ecrans/)
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '{}');

// A — les motifs interdits (une invitation à écrire un N°, ou une valeur proposée).
const INTERDITS = [
  ['carte « N° à écrire » du Stock', /function NumerosAEcrire\b|useNumerosAEcrire\(|<NumerosAEcrire\b|data-numeros-fait=/],
  ['tâche « nouveaux N° à écrire » de Ma journée', /id: 'numeros-nouveaux'/],
  ['feuille « Nouveaux N° à écrire »', /<NouveauxNumerosHost\b|function NouveauxNumerosHost\b/],
  ['rangée « Nouveaux N° à écrire » d’Annonces', /tr\('v4a\.nouveauxNum'\)|nNumerosAEcrire=\{/],
  ['carte des N° changés « Nouveau N° à écrire »', /\{blocAEcrire\(\)\}|data-numeros-a-ecrire=/],
  ['question « As-tu écrit le N° … ? » avant d’imprimer', /As-tu écrit le N°/],
  ['liste `vrm_numeros_a_ecrire` remplie', /save\(CLE_A_ECRIRE/],
  ['« à trancher » numeros-a-ecrire publié', /publierATrancher\('numeros-a-ecrire'/],
  ['N° proposé dans le champ de saisie', /placeholder=\{String\(nextNumero\)\}/],
  ['N° proposé dans « Compléter »', /numeroPropose=\{/],
  ['« Écris N° … à sa place »', /tr\('bd\.ne\.ecris'/],
];
function jugerSources(app, extras) {
  const t = sansCommentaires(app + '\n' + extras);
  return INTERDITS.map(([nom, re]) => [nom, re.test(t)]);
}
const app = sourceApp(RACINE);
const extras = ['src/aTrancher.js', 'src/santeDonnees.js', 'src/ecrans/AnnoncesEgalite.jsx', 'src/natif/ecrans/Annonces.jsx', 'src/stockV2/StockV2.jsx'].map(lire).join('\n');
console.log('\nA. Aucune invitation à écrire un N°, aucune valeur proposée');
for (const [nom, trouve] of jugerSources(app, extras)) dit(!trouve, `plus de ${nom}`);
const aT = sansCommentaires(lire('src/aTrancher.js')), sD = sansCommentaires(lire('src/santeDonnees.js'));
dit(!/'numeros-a-ecrire'/.test(aT) && !/'numeros-a-ecrire'/.test(sD), 'À trancher et la santé des données ne listent plus « Nouveaux N° à écrire »');

// B — les textes visibles (français, la source ; les 4 autres langues suivent la même clé).
console.log('\nB. Les phrases ne disent plus « écris » / « à écrire »');
const fr = {};
for (const f of fs.readdirSync(path.join(RACINE, 'src/i18n/langues/fr'))) {
  const s = lire('src/i18n/langues/fr/' + f);
  for (const m of s.matchAll(/^\s*"([^"]+)":\s*(.+?),?\s*$/gm)) fr[m[1]] = m[2];
}
const CLES = ['pn.numeros.vrm.desc', 'acc.numero.donne.apres', 'acc.numero.demande.apres', 'nd.choix.vrm.consequence', 'egalite.numerosDonnes',
  'rg.num.archive', 'atv.reserves', 'atv.reserve', 'etq.qui.vrm.sous', 'lia.fait.propreNumero', 'cj.1', 'arv.fait.ecris', 'arv.fait.ecrisN',
  'ru.rep.ecris', 'nn.reglage.vrm.phrase', 'annonces.passer', 'annonces.donnerNeufArticle',
  // (12 déc., lot annonces) « Nouvel article » : après « Réserver le N° », la feuille et la rangée disaient « Note ce N° sur
  // l'article » (en ambre) — la même invitation, sous un autre verbe.
  'ea.geste.carton', 'ea.prep.pied', 'ea.ecrisCarton',
  // (29 déc., revue vinted-annonces) le toast de l'import (« N°12 : à noter sur ton article ») : un constat, jamais une invitation.
  'imps.neufsToast1', 'imps.neufsToast'];
const INVITE = /[ée]cri[st]|à écrire|à noter|\{nextNumero\}|\bnote[rz]?\b[^.]*\bN°/i;   // (29 déc.) + « à noter »
for (const k of CLES) dit(fr[k] != null && !INVITE.test(fr[k]), `« ${k} » : ${String(fr[k] || '(absente)').slice(0, 70)}`);
dit(INVITE.test('Note ce N° sur l’article') && !INVITE.test('Ce N° lui est réservé'), 'la règle reconnaît « Note ce N° » (contrôle du contrôle)');
dit(!/[ée]cris-le sur le carton/.test(lire('vinted-sync-extension/vinted-capture.js')), 'l’extension ne dit plus « écris-le sur le carton » à côté de « Publier »');
dit(!/[ée]cris N°|à écrire à la main/.test(sansCommentaires(lire('src/bordereauVenteEmail.js'))), 'le bordereau « imprimé sans N° » ne dit plus « écris »');

// C — le N° changé, information passive : jamais pour un article vendu ou absent.
(async () => {
  console.log('\nC. « N° changé » : seulement un article présent, jamais vendu');
  let N = null; try { N = await import('file://' + path.join(RACINE, 'src/numerosNouvelles.js')); } catch (_) { N = null; }
  const ch = N && N.changementNumeroPresent;
  dit(typeof ch === 'function', '`changementNumeroPresent` existe (src/numerosNouvelles.js)');
  const juger = (f) => {
    const fiche = { numero: '10', reattribue: { de: '5', vers: '10', at: '2026-12-10T10:00:00Z' } };
    const r = [];
    const ok = f && f(fiche, { present: true, vendu: false });
    r.push(['présent, pas vendu ⇒ dit « 5 → 10 »', !!(ok && ok.de === '5' && ok.vers === '10')]);
    r.push(['VENDU ⇒ rien', !!f && f(fiche, { present: true, vendu: true }) === null]);
    r.push(['vendu « pas su » ⇒ rien', !!f && f(fiche, { present: true }) === null]);
    r.push(['absent (plus en ligne) ⇒ rien', !!f && f(fiche, { present: false, vendu: false }) === null]);
    r.push(['fiche repassée à un autre N° ⇒ rien', !!f && f({ ...fiche, numero: '12' }, { present: true, vendu: false }) === null]);
    r.push(['sans changement ⇒ rien', !!f && f({ numero: '10' }, { present: true, vendu: false }) === null]);
    return r;
  };
  for (const [m, c] of juger(ch)) dit(c, m);

  // D — l'attribution automatique reste.
  console.log('\nD. L’app numérote toujours (bloc <numerotation-passage> exécuté)');
  const { charger, passageAvec } = require('./_numerotation-vm.cjs');
  const L = await charger(RACINE);
  const jouer = (Lx) => {
    const r = passageAvec(Lx, { items: [{ id: 9301, title: 'Salomon', _acc: { vinted_user_id: '111' }, t: 1 }, { id: 9314, title: 'Asics', _acc: { vinted_user_id: '111' }, t: 2 }],
      fiches: { 9301: { numero: '7' } }, pool: [1, 2, 3, 4, 5, 6, 7], complets: { 111: true } });
    const f = (r && r.fiches) || {};
    return { ok: !!(f['9314'] && String(f['9314'].numero) === '8' && f['9301'] && String(f['9301'].numero) === '7'), d: r && r.erreur ? r.erreur : JSON.stringify(f).slice(0, 160) };
  };
  const a = L && L.corps ? jouer(L) : { ok: false, d: 'bloc <numerotation-passage> introuvable' };
  dit(a.ok, 'une annonce en ligne sans N° (lecture complète) reçoit le N° suivant (8) ; la N°7 ne bouge pas', a.d);

  // M — mutations : chaque garde doit tomber rouge si on la réaffaiblit.
  console.log('\nM. Mutations (chaque garde réaffaiblie ⇒ rouge)');
  const muter = [
    ['remettre la carte du Stock', 'function NumerosAEcrire() { return null; }'],
    ['remettre la tâche de Ma journée', "jobs.push({ id: 'numeros-nouveaux', n: 1 });"],
    ['remettre la feuille', '<NouveauxNumerosHost/>'],
    ['remettre le N° proposé dans le champ', '<EnLigne placeholder={String(nextNumero)}/>'],
    ['remettre « Compléter » avec un N° proposé', '<Completer numeroPropose={()=>String(nextNumero)}/>'],
    ['remettre la liste à écrire', 'save(CLE_A_ECRIRE, { v: 1, items: [] });'],
    ['remettre la question avant d’imprimer', "askConfirm({ title: `As-tu écrit le N°${n} là où l’article est rangé ?` });"],
  ];
  for (const [nom, bout] of muter) dit(jugerSources(app + '\n' + bout, extras).some(([, t]) => t), `mutation « ${nom} » ⇒ rouge`);
  const mutCh = (fiche) => { const ra = fiche && fiche.reattribue; return ra ? { de: String(ra.de), vers: String(fiche.numero), at: ra.at } : null; };   // ignore vendu/présent
  dit(juger(mutCh).some(([, c]) => !c), 'mutation « dire le N° changé d’un article vendu » ⇒ rouge');
  if (L && L.corps) {
    const casse = jouer({ ...L, corps: L.corps.replace(/numeroNeufPermis\(/g, '(() => false)(') });
    dit(!casse.ok, 'mutation « l’attribution automatique cassée (aucun N° neuf) » ⇒ rouge (D)', casse.d);
  }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})();
