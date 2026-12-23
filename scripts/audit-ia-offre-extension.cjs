#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-ia-offre-extension — L'OFFRE EXTENSION (10 €) ET LE GRATUIT N'ONT AUCUNE IA (22 déc. 2026)
//  Julien : « simulation 10 balles, il y a pas d'IA ». La porte est UNE : `apiModele` (src/iaNavigateur.js) rend null
//  quand le plan publié par le serveur est 'gratuit' ou 'extension' ; `publierAbonnement` (src/abonnement/etatAbonnement.js)
//  la pose ; le propriétaire de l'installation et l'abonné d'avant ne sont jamais bridés ; « pas su » ⇒ fermée (23 déc.).
//  Ce banc EXÉCUTE les vrais modules (import ESM) avec un faux `window.LanguageModel`, puis vérifie qu'aucun fichier de
//  src/ ne lit l'API Prompt de Chrome sans passer par la porte.
//  `--racine <dossier>` : jouer sur un autre arbre (rouge sur origin/main : la porte n'existe pas).
//  `--mutations` : chaque garde affaiblie doit rendre le banc rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const MUTER = args.includes('--mutations');

const MUTATIONS = [
  // (23 déc.) `porte()` et `iaPermiseParOffre()` lisent le MÊME état (src/abonnement/porteIa.js) : la porte retirée = les deux lignes.
  ['porte retirée de apiModele', 'src/iaNavigateur.js', '    if (!porte()) return null;\n    if (!w) return null;\n    if (!iaPermiseParOffre()) return null;\n', '    if (!w) return null;\n'],
  // (23 déc., train app 6) La liste n'est plus recopiée : la SEULE règle est `OFFRE_MINIMALE.ia` / `RANG_OFFRE` (plan-regle.js).
  ['extension ouverte à l’IA (règle unique)', 'api/_lib/plan-regle.js', '  ia: PLAN_PRO,', '  ia: PLAN_EXTENSION,'],
  ['gratuit ouvert à l’IA (règle unique)', 'api/_lib/plan-regle.js', 'gratuit: 0, extension: 1,', 'gratuit: 2, extension: 1,'],
  ['liste recopiée dans l’app', 'src/abonnement/porteIa.js', '  try { return iaPermise(plan); } catch (_) { return false; }', "  try { return !['gratuit'].includes(plan); } catch (_) { return false; }"],
  ['plan jamais posé par publierAbonnement', 'src/abonnement/etatAbonnement.js', "  poserPlanIA(planIaDe(x && typeof x === 'object' ? { ...x, proprietaire: x.proprietaire === true || e.etat === 'proprietaire' } : null));\n", ''],
  ['propriétaire bridé', 'src/abonnement/etatAbonnement.js', "poserPlanIA(planIaDe(x && typeof x === 'object' ? { ...x, proprietaire: x.proprietaire === true || e.etat === 'proprietaire' } : null));", "poserPlanIA(x && typeof x === 'object' ? x.plan : null);"],
  // (23 déc., intégration IA — grille du 22 déc.) « pas su » est FERMÉ : l'ouvrir doit rendre le banc rouge.
  ['« pas su » ouvert', 'src/abonnement/porteIa.js', '  try { return iaPermise(plan); } catch (_) { return false; }', '  try { return plan == null || iaPermise(plan); } catch (_) { return true; }'],
  ['lecture directe de LanguageModel', 'src/ReponsesRapidesApp.jsx', 'const apiIaPresente = () => { try { return !!apiModele(); } catch (_) { return false; } };', "const apiIaPresente = () => !!(typeof window !== 'undefined' && window.LanguageModel);"],
];

function copierArbre(src) {
  const dst = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ia-offre-'));
  fs.mkdirSync(path.join(dst, 'src'), { recursive: true });
  fs.cpSync(path.join(src, 'src'), path.join(dst, 'src'), { recursive: true });
  fs.cpSync(path.join(src, 'api', '_lib'), path.join(dst, 'api', '_lib'), { recursive: true });
  fs.copyFileSync(path.join(src, 'package.json'), path.join(dst, 'package.json'));
  return dst;
}

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

function listerSources(dir, acc = []) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name);
    if (n.isDirectory()) listerSources(p, acc);
    else if (/\.(js|jsx|mjs)$/.test(n.name)) acc.push(p);
  }
  return acc;
}

async function jouer(racine) {
  const ko = [];
  const ok = (cond, quoi) => { if (!cond) ko.push(quoi); };
  const fichier = (r) => path.join(racine, r);
  if (!fs.existsSync(fichier('src/iaNavigateur.js'))) return ['src/iaNavigateur.js absent'];
  // Le module i18n de l'app lit `localStorage` et `navigator` : un décor minimal suffit (aucun réseau).
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
  let ia, abo;
  try {
    ia = await import(pathToFileURL(fichier('src/iaNavigateur.js')).href + '?t=' + Date.now());
    abo = await import(pathToFileURL(fichier('src/abonnement/etatAbonnement.js')).href + '?t=' + Date.now());
  } catch (e) { return ['import impossible : ' + e.message]; }
  if (typeof ia.poserPlanIA !== 'function' || typeof ia.iaPermiseParOffre !== 'function') return ['porte de l\'offre absente (poserPlanIA / iaPermiseParOffre)'];
  const faux = { LanguageModel: { create: async () => ({ prompt: async () => '{}', destroy() {} }), availability: async () => 'available' } };
  // 1. La porte, directement.
  for (const plan of ['extension', 'gratuit']) {
    ia.poserPlanIA(plan);
    ok(ia.apiModele(faux) === null, `${plan} : apiModele doit rendre null`);
    ok((await ia.etatModele({ w: faux })) === 'absente', `${plan} : etatModele doit dire « absente »`);
    ok((await ia.ouvrirSession({ w: faux })) === null, `${plan} : aucune session`);
    if (typeof ia.imageDisponible === 'function') ok((await ia.imageDisponible({ w: faux })) === false, `${plan} : image indisponible`);
  }
  for (const plan of [null, '', 'inconnu']) {
    ia.poserPlanIA(plan);
    ok(ia.apiModele(faux) === null, `${JSON.stringify(plan)} : « pas su » ⇒ aucune IA (grille du 22 déc.)`);
  }
  for (const plan of ['solo', 'pro', 'illimite', 'proprietaire']) {
    ia.poserPlanIA(plan);
    ok(ia.apiModele(faux) === faux.LanguageModel, `${JSON.stringify(plan)} : l'IA de Chrome doit rester permise`);
    ok((await ia.etatModele({ w: faux })) === 'disponible', `${JSON.stringify(plan)} : etatModele « disponible »`);
  }
  // 2. Le plan publié par le serveur pose la porte (la même instance de module : celle qu'importe etatAbonnement).
  const iaAbo = await import(pathToFileURL(fichier('src/iaNavigateur.js')).href);
  const pub = (x) => abo.publierAbonnement(x);
  pub({ plan: 'extension', acces: true, statut: 'active' });
  ok(iaAbo.apiModele(faux) === null, 'abonnement Extension publié : aucune IA');
  pub({ plan: 'gratuit', acces: true });
  ok(iaAbo.apiModele(faux) === null, 'Gratuit publié : aucune IA');
  pub({ plan: 'pro', acces: true, statut: 'active' });
  ok(iaAbo.apiModele(faux) === faux.LanguageModel, 'Pro publié : IA permise');
  pub({ plan: 'extension', proprietaire: true, acces: true });
  ok(iaAbo.apiModele(faux) === faux.LanguageModel, 'propriétaire : jamais bridé');
  pub({ plan: null, planRaison: 'cgv-anterieures', acces: true, statut: 'active' });
  ok(iaAbo.apiModele(faux) === faux.LanguageModel, 'abonné d’avant (jamais bridé) : IA permise');
  pub(null);
  ok(iaAbo.apiModele(faux) === null, 'réponse illisible : « pas su » ⇒ aucune IA');
  // 3. Aucun fichier ne lit l'API Prompt sans la porte.
  for (const f of listerSources(fichier('src'))) {
    const rel = path.relative(racine, f).split(path.sep).join('/');
    if (rel === 'src/iaNavigateur.js') continue;
    const t = sansCommentaires(fs.readFileSync(f, 'utf8'));
    ok(!/\bLanguageModel\b|\bai\s*(?:&&\s*\w+\.ai\s*)?\.\s*languageModel\b|\.ai\.languageModel/.test(t), `${rel} lit l'API Prompt de Chrome sans passer par apiModele`);
  }
  return ko;
}

(async () => {
  const ko = await jouer(RACINE);
  if (ko.length) { console.log('ROUGE audit-ia-offre-extension :\n  - ' + ko.join('\n  - ')); }
  else console.log('VERT audit-ia-offre-extension : Extension (10 €) et Gratuit sans IA ; 19,99 €, 24,99 €, ancien solo, propriétaire libres ; « pas su » fermé ; une seule porte.');
  if (!MUTER) process.exit(ko.length ? 1 : 0);
  if (ko.length) process.exit(1);
  let vivantes = 0;
  for (const [nom, rel, avant, apres] of MUTATIONS) {
    const arbre = copierArbre(RACINE);
    try {
      const f = path.join(arbre, rel);
      const t = fs.readFileSync(f, 'utf8');
      if (!t.includes(avant)) { console.log(`  mutation « ${nom} » : texte introuvable (banc à mettre à jour)`); vivantes++; continue; }
      fs.writeFileSync(f, t.replace(avant, apres));
      const r = await jouer(arbre);
      console.log(`  mutation « ${nom} » : ${r.length ? 'tuée' : 'VIVANTE'}`);
      if (!r.length) vivantes++;
    } finally { fs.rmSync(arbre, { recursive: true, force: true }); }
  }
  console.log(vivantes ? `ROUGE : ${vivantes} mutation(s) vivante(s)` : `VERT : ${MUTATIONS.length}/${MUTATIONS.length} mutations tuées`);
  process.exit(vivantes ? 1 : 0);
})();
