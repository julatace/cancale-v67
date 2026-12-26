#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// FRANÇAIS SEUL AU LANCEMENT (18 déc. 2026, décision de Julien — revue de lancement B6)
// ═══════════════════════════════════════════════════════════════════════════
// Plusieurs écrans ne sont traduits qu'en partie : au lancement, le choix de la langue est CACHÉ et une langue déjà
// rangée (`vrm_langue`) ou celle du navigateur est IGNORÉE — tout s'affiche en français. Réversible : rien n'est effacé,
// `tr()` et les dictionnaires restent entiers (audit-traduction les juge, crochet de banc ouvert).
// Ce contrôle EXÉCUTE src/i18n/index.js SANS le crochet de banc :
//   L1 le drapeau est fermé ; L2 une langue rangée (« en ») et un navigateur anglais ⇒ français ;
//   L3 appliquer / choisir une autre langue ⇒ rien ne change, rien n'est rangé, `vrm_langue` n'est pas effacé ;
//   L4 le sélecteur des pages publiques, Paramètres → Langue et la carte « VRM est en … » sont cachés.
//   node scripts/audit-langue-lancement.cjs --mutation → le drapeau rouvert en mémoire : doit passer au ROUGE.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + d : ''}`); };
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');

(async () => {
  delete globalThis.__vrmBancLangues;
  // Le module de la langue, copié tel quel (la mutation y rouvre le drapeau).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'langue-lancement-'));
  fs.cpSync(path.join(R, 'src', 'i18n'), path.join(tmp, 'i18n'), { recursive: true });
  const pIdx = path.join(tmp, 'i18n', 'index.js');
  require('./_i18n-copie.cjs').pointerServeurI18n(pIdx);   // (24 déc.) l'import du serveur, vers le vrai module
  if (MUTATION) fs.writeFileSync(pIdx, fs.readFileSync(pIdx, 'utf8').replace('export const CHOIX_LANGUE_OUVERT = false;', 'export const CHOIX_LANGUE_OUVERT = true;'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const store = { vrm_langue: '"en"' };
  globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  try { Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US', languages: ['en-US', 'en'] }, configurable: true }); } catch (_) {}
  const I = await import(pathToFileURL(pIdx).href);

  dit(I.CHOIX_LANGUE_OUVERT === false && I.choixLangueOuvert() === false, 'L1 le choix de la langue est fermé au lancement');
  dit(I.langueInitiale() === 'fr', 'L2 une langue rangée (« en ») et un navigateur anglais ⇒ français', I.langueInitiale());
  dit(!('vrm_langue_detectee' in store), 'L2 aucune langue du navigateur notée (rien à rouvrir par erreur)');
  await I.appliquerLangue('en');
  dit(I.langueCourante() === 'fr', 'L3 appliquer « en » (relu du nuage, autre onglet) ⇒ reste en français', I.langueCourante());
  const r = await I.choisirLangue('de');
  dit(r === false && store.vrm_langue === '"en"', 'L3 choisir « de » ⇒ rien n’est rangé, et le choix d’avant n’est pas effacé (réversible)', JSON.stringify(store));
  dit(I.tr('reglages.langue.lib') !== 'reglages.langue.lib', 'L3 `tr()` répond toujours (les textes restent traduits, rien n’est retiré)');

  const choix = lire('src/i18n/ChoixLangue.jsx'), reg = lire('src/ecrans/Reglages.jsx'), an = lire('src/accueilNouveaux/AccueilNouveaux.jsx');
  dit(/if \(!choixLangueOuvert\(\)\) return null;/.test(choix), 'L4 le sélecteur des pages publiques (accueil, connexion, tarifs) est caché');
  dit(/\.\.\.\(choixLangueOuvert\(\) \? \[\{ id:'langue',/.test(reg) && !/^\s*\{ id:'langue', type:'panneau'/m.test(reg), 'L4 Paramètres → Langue est caché');
  dit(/l === 'fr'/.test(an) && /if \(!d \|\| d\.vu \|\| langueChoisie\(\) \|\| l === 'fr'/.test(an), 'L4 la carte « VRM est en … » ne se montre jamais en français');

  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} audit-langue-lancement${MUTATION ? ' (mutation : drapeau rouvert)' : ''} : ${ok} ✅ · ${ko} ❌`);
  if (MUTATION) { console.log(ko ? '✅ la mutation est vue (le contrôle sait échouer)' : '❌ la mutation passe : le contrôle ne mesure rien'); process.exit(ko ? 0 : 1); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
