#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-ia-offre-extension — L'OFFRE EXTENSION (10 €) ET LE GRATUIT N'ONT AUCUNE IA (22 déc. 2026)
//  Julien : « simulation 10 balles, il y a pas d'IA ». La porte est UNE : `apiModele` (src/iaNavigateur.js) rend null
//  quand le plan publié par le serveur est 'gratuit' ou 'extension' ; `publierAbonnement` (src/abonnement/etatAbonnement.js)
//  la pose ; le propriétaire de l'installation et « pas su » ne sont jamais bridés.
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
  // (23 déc., train app 6) UNE règle (`iaPermise`, plan-regle.js), UNE source (le plan courant de planVentes, posé par la
  // réponse du serveur) ; « pas su » FERMÉ (« pas su ne vaut pas oui »), propriétaire `illimite`, ancien solo gardé.
  ['porte retirée de apiModele', 'src/iaNavigateur.js', '    if (!porte()) return null;\n', ''],
  ['extension ouverte à l’IA (règle unique)', 'api/_lib/plan-regle.js', '  ia: PLAN_PRO,', '  ia: PLAN_EXTENSION,'],
  ['gratuit ouvert à l’IA (règle unique)', 'api/_lib/plan-regle.js', 'gratuit: 0, extension: 1,', 'gratuit: 2, extension: 1,'],
  ['liste recopiée dans l’app', 'src/abonnement/porteIa.js', 'return iaPermise(r && r.plan);', "return !['gratuit'].includes(r && r.plan);"],
  ['« pas su » ⇒ IA ouverte', 'api/_lib/plan-regle.js', "export const iaPermise = (plan) => plan != null && offreOuvre(plan, 'ia');", "export const iaPermise = (plan) => offreOuvre(plan, 'ia');"],
  ['« pas su » ⇒ IA ouverte (porte)', 'src/abonnement/porteIa.js', 'return iaPermise(r && r.plan); } catch (_) { return false; }', 'return !r || r.plan == null || iaPermise(r.plan); } catch (_) { return true; }'],
  ['plan jamais posé par la réponse du serveur', 'src/abonnement/planVentes.js', "suivreAbonnement((x) => { if (x && typeof x === 'object' && x.ok !== false) poser(regleVentes(x)); });", ''],
  ['propriétaire bridé', 'api/_lib/plan-regle.js', 'if (x.proprietaire === true) return Object.freeze({ plan: PLAN_ILLIMITE,', 'if (x.proprietaire === true) return Object.freeze({ plan: null,'],
  ['ancien solo bridé', 'api/_lib/plan-regle.js', 'solo: 2, pro: 2,', 'solo: 1, pro: 2,'],
  ['porte jamais posée par l’entrée de l’app', 'src/main.jsx', "import './abonnement/porteIa.js';", '// (retiré)'],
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
    ia = await import(pathToFileURL(fichier('src/iaNavigateur.js')).href);   // la même instance que celle de porteIa
    abo = await import(pathToFileURL(fichier('src/abonnement/etatAbonnement.js')).href);   // la MÊME instance que planVentes
    await import(pathToFileURL(fichier('src/abonnement/porteIa.js')).href);   // pose la porte (comme src/main.jsx)
  } catch (e) { return ['import impossible : ' + e.message]; }
  if (typeof ia.iaPermiseParOffre !== 'function') return ['porte de l\'offre absente (iaPermiseParOffre)'];
  const faux = { LanguageModel: { create: async () => ({ prompt: async () => '{}', destroy() {} }), availability: async () => 'available' } };
  const ferme = async (quoi) => {
    ok(ia.apiModele(faux) === null, `${quoi} : apiModele doit rendre null`);
    ok((await ia.etatModele({ w: faux })) === 'absente', `${quoi} : etatModele doit dire « absente »`);
    ok((await ia.ouvrirSession({ w: faux })) === null, `${quoi} : aucune session`);
    if (typeof ia.imageDisponible === 'function') ok((await ia.imageDisponible({ w: faux })) === false, `${quoi} : image indisponible`);
  };
  const ouverte = async (quoi) => {
    ok(ia.apiModele(faux) === faux.LanguageModel, `${quoi} : l'IA de Chrome doit être permise`);
    ok((await ia.etatModele({ w: faux })) === 'disponible', `${quoi} : etatModele « disponible »`);
  };
  ok(/^import '\.\/abonnement\/porteIa\.js';/m.test(fs.readFileSync(fichier('src/main.jsx'), 'utf8')), 'src/main.jsx pose la porte de l’IA (import de porteIa.js)');
  // 1. « Pas su » (rien de publié encore) : FERMÉE — l'écran attend, jamais une IA ouverte par défaut.
  await ferme('« pas su » (rien de lu)');
  // 2. Le plan publié par le serveur (la même instance de module que celle qu'importe iaNavigateur).
  const pub = (x) => abo.publierAbonnement(x);
  for (const plan of ['extension', 'gratuit']) { pub({ ok: true, plan, acces: true, statut: 'active' }); await ferme(`${plan} publié`); }
  for (const plan of ['pro', 'illimite', 'solo']) { pub({ ok: true, plan, acces: true, statut: 'active' }); await ouverte(`${plan} publié`); }
  pub({ ok: true, plan: 'extension', proprietaire: true, acces: true });
  await ouverte('propriétaire (plan extension)');
  pub({ ok: true, plan: 'zzz', acces: true });
  await ferme('plan illisible');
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
  else console.log('VERT audit-ia-offre-extension : Extension (10 €) et Gratuit sans IA ; « pas su » fermé ; Solo, Pro, Illimité, propriétaire libres ; une seule porte.');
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
