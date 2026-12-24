#!/usr/bin/env node
// (24 déc., repris de #2214 — capture iPhone de Julien du 17 déc. : « … taille 36,5 · 36.5 ») Le titre AFFICHÉ « Modèle · taille »
// (src/natif/v4.jsx `titreTaille`, `titreSansTaille`) compare la taille en NOMBRE : « 36,5 » = « 36.5 », et une taille écrite nue à
// la fin du titre n'est pas redite. Le code est EXÉCUTÉ (les deux fonctions extraites du vrai fichier) ; `--prouve` remet l'ancienne
// comparaison et exige le rouge.
const fs = require('fs'); const path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'natif', 'v4.jsx'), 'utf8');
function charger(src) {
  const debut = src.indexOf('const TAILLE_ECRITE'); const fin = src.indexOf('export function titreTailleColle');
  if (debut < 0 || fin < 0) throw new Error('titreTaille introuvable dans src/natif/v4.jsx');
  const code = src.slice(debut, fin).replace(/export function/g, 'function');
  return new Function(code + '\nreturn { titreTaille, titreSansTaille };')();
}
function juger(src) {
  let rouges = 0; const dit = (ok, m, x) => { if (!ok) rouges++; console.log((ok ? '✅ ' : '❌ ') + m + (ok ? '' : ' — ' + JSON.stringify(x))); };
  let F; try { F = charger(src); } catch (e) { dit(false, 'chargement', String(e)); return 1; }
  const cas = [
    ['Nike Air Max 1 taille 36,5', '36.5', 'Nike Air Max 1 · 36.5', 'T1 « taille 36,5 » et la taille lue « 36.5 » : une seule fois'],
    ['Nike Air Max 1 36,5', '36.5', 'Nike Air Max 1 · 36.5', 'T2 taille nue en fin de titre, virgule : une seule fois'],
    ['Asics Gel Lyte 42', '42', 'Asics Gel Lyte · 42', 'T3 taille nue en fin de titre : une seule fois'],
    ['Nike Samba taille 40', '40', 'Nike Samba · 40', 'T4 « taille 40 » (inchangé)'],
    ['Nike Air Max 90', '42', 'Nike Air Max 90 · 42', 'T5 un nombre du modèle qui n\'est PAS la taille reste'],
    ['Veste camel – Taille 38', '38', 'Veste camel · 38', 'T6 le tiret long part avec la taille (inchangé)'],
  ];
  for (const [t, ta, attendu, m] of cas) { const v = F.titreTaille(t, ta); dit(v === attendu, m, v); }
  dit(F.titreSansTaille('Nike Air Max 1 taille 36,5', '36.5') === 'Nike Air Max 1', 'S1 titreSansTaille suit la même comparaison', F.titreSansTaille('Nike Air Max 1 taille 36,5', '36.5'));
  console.log(`\n${rouges ? '❌' : '✅'} audit-titre-taille : ${rouges} rouge(s)`);
  return rouges;
}
if (process.argv.includes('--prouve')) {
  const mut = SRC.split(".replace(/\\\\?[.,]/g, '[.,]')").join('');
  if (mut === SRC) { console.log('❌ mutation introuvable'); process.exit(1); }
  console.log('— mutation : la virgule ne vaut plus le point —');
  const r = juger(mut);
  console.log(r ? '✅ mutation ⇒ rouge (la règle est jugée)' : '❌ mutation ⇒ vert : le contrôle ne juge rien');
  process.exit(r ? 0 : 1);
}
process.exit(juger(SRC) ? 1 : 0);
