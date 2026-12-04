// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES AUTOMATIQUES SUR LEBONCOIN ET VESTIAIRE (4 déc. 2026, ext. 5.524.0 `offresautosites`)
//        node scripts/audit-offres-auto-sites.cjs [--prouve] [--recopie]
//
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) : le moteur `offresAutoSitesTick` jusqu'au geste, et le geste
//  lui-même (`repondreOffreLbc`, `repondreOffreVcInterface`, `repondreLeboncoin`) jusqu'à l'ordre donné à la (fausse) page.
//   G0 le bloc <offres-auto-sites-regle> est le MÊME dans src/offresAutoSites.js et background.js
//   G1 ÉTEINT par défaut : sans réglage (ou `main` pas lu, ou un réglage d'un AUTRE compte / site) ⇒ aucun ordre, rien de prévu
//   G2 le délai au hasard : la 1re vue PRÉVOIT (3 à 20 min, tiré), rien ne part avant ; puis UN geste
//   G3 accepter : ≥ son seuil et ≥ le plancher ⇒ l'ordre « accepter » (Leboncoin et Vestiaire) ; sans plancher ⇒ jamais ;
//      plancher au-dessus du seuil ⇒ jamais sous le plancher ; la garde du prix passe en mode AUTO (aucune confirmation)
//   G4 chaque offre UNE fois : passages suivants ⇒ aucun second ordre ; un geste parti sans preuve n'est jamais refait
//   G5 la note de l'acheteur (là où elle existe) ≤ seuil ⇒ ni acceptation ni contre-offre ; le refus reste permis
//   G6 les gardes du geste : onglet sur un AUTRE compte ⇒ rien (l'offre reste prévue) ; pause 403/429 ⇒ rien ; plafond de
//      l'heure (moins la réserve) ⇒ rien ; vérification (captcha) ⇒ arrêt
//   G7 geste jamais APPRIS ⇒ aucun onglet, aucun ordre, dit une fois
//   G8 refuser avec SON message ; contrer par paliers (jamais sous le plancher, un palier puis le suivant)
//   G9 la relance d'une offre ACCEPTÉE sans achat : seulement après le délai ET l'annonce LUE en vente après ; une fois
//   G10 la règle (pure) : table de cas
//
//  `BG_SRC=<fichier>` : la même preuve sur une autre copie (le code d'avant, une mutation). `--prouve` : chaque mutation ⇒
//  au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const F_APP = path.join(RACINE, 'src', 'offresAutoSites.js');
const F_BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BLOC_RE = /\/\/ <offres-auto-sites-regle>[^\n]*\n([\s\S]*?)[ \t]*\/\/ <\/offres-auto-sites-regle>/;

if (process.argv.includes('--recopie')) {
  const m = BLOC_RE.exec(fs.readFileSync(F_APP, 'utf8'));
  if (!m) { console.error('bloc introuvable dans src/offresAutoSites.js'); process.exit(1); }
  const t = fs.readFileSync(F_BG, 'utf8');
  if (!BLOC_RE.test(t)) { console.error('bloc introuvable dans background.js'); process.exit(1); }
  fs.writeFileSync(F_BG, t.replace(BLOC_RE, () => `// <offres-auto-sites-regle> — COPIE de src/offresAutoSites.js (scripts/audit-offres-auto-sites.cjs --recopie). Ne pas modifier ici.\n${m[1]}// </offres-auto-sites-regle>`));
  console.log('bloc recopié');
  process.exit(0);
}
