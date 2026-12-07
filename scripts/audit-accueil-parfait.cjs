// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE CHEMIN D'UN NOUVEAU CLIENT » (7 déc., accueil-parfait).
//
//  Julien : « la connexion doit être parfaite, les mails de connexion, mot de passe oublié…
//  il va y avoir aucun bug ». Ce qui se juge sans navigateur (le banc de rendu est
//  scripts/bancs/accueil-parfait.cjs) :
//   T  les tests du parcours tournent ici (ils n'avaient aucune porte en CI) :
//      la page du lien en cinq langues, la langue du navigateur sur cinq langues,
//      l'inscription (erreurs traduites, un envoi par geste) ;
//   L  l'e-mail de récupération porte la langue du compte dans son lien (`l=`) et la page
//      la lit ; un modèle d'e-mail sans elle ⇒ la page retomberait au français ;
//   S  le paiement Stripe s'ouvre dans la langue de VRM : l'app envoie `langue`, le serveur
//      la passe à `locale` par une liste blanche (jamais une valeur brute du navigateur) ;
//   E  aucune erreur anglaise brute du serveur d'authentification n'arrive à l'écran :
//      chaque repli d'erreur de Connexion.jsx passe par `erreurAuthLisible`.
//  `AUDIT_RACINE=<arbre>` juge un autre arbre (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };
const rouges = []; const verts = [];
const ok = (cond, nom) => (cond ? verts : rouges).push(nom);

// T — les tests du parcours.
for (const t of ['scripts/tests/recuperation-langues.test.mjs', 'scripts/tests/langue-compte.test.mjs', 'scripts/tests/inscription-parcours.test.mjs']) {
  const f = path.join(RACINE, t);
  if (!fs.existsSync(f)) { ok(false, `T ${t} absent`); continue; }
  const r = spawnSync(process.execPath, ['--test', f], { encoding: 'utf8', cwd: RACINE, timeout: 120000 });
  ok(r.status === 0, `T ${path.basename(t)}` + (r.status === 0 ? '' : ` — ${(r.stdout + r.stderr).split('\n').filter((l) => /not ok|Error|assert/i.test(l)).slice(0, 3).join(' | ')}`));
}

// L — la langue voyage dans le lien de récupération.
const modele = lire('supabase/templates/recovery.html');
const liens = [...modele.matchAll(/href="([^"]*recuperation\.html[^"]*)"/g)].map((m) => m[1]);
ok(liens.length > 0 && liens.every((h) => /[&?#](?:amp;)?l=(fr|en|es|it|de)\b/.test(h) || /l=\{\{/.test(h)), 'L chaque lien de l’e-mail de récupération porte sa langue (l=)');
const page = lire('public/recuperation.js');
ok(/export function langueRecuperation/.test(page) && /\bl\b.*=.*get\(['"]l['"]\)|get\('l'\)|getAll?\(["']l["']\)/.test(page), 'L la page du lien lit `l=`');

// S — Stripe dans la langue de VRM, par liste blanche.
const app = lire('src/App.jsx'), compte = lire('api/compte.js');
const stripe = (app.match(/async function ouvrirStripe[\s\S]{0,1500}/) || [''])[0];
ok(/mode === 'checkout'[^\n]*langue:\s*langueCourante\(\)/.test(stripe), 'S l’app envoie la langue au paiement (ouvrirStripe)');
ok(/locale:\s*langueStripe/.test(compte) && /\[\s*'fr'\s*,\s*'en'\s*,\s*'es'\s*,\s*'it'\s*,\s*'de'\s*\]\.includes\(/.test(compte), 'S le serveur pose `locale` depuis une liste blanche');
ok(!/locale:\s*'fr'/.test(compte), 'S plus de `locale: \'fr\'` figé');

// E — aucun anglais brut du serveur à l'écran.
const cx = lire('src/ecrans/Connexion.jsx');
// Seul le refus anti-robot repasse `r.error` tel quel : c'est NOTRE message (msgCaptcha*, traduit).
const bruts = cx.split('\n').filter((l) => /error:\s*r\.error\b/.test(l) && !/r\.captcha/.test(l));
ok(/erreurAuthLisible\(r\.error\)/.test(cx) && bruts.length === 0, 'E les replis d’erreur de Connexion.jsx passent par erreurAuthLisible');
ok(/export\s*\{[^}]*erreurAuthLisible/.test(app) || /export (const|function) erreurAuthLisible/.test(app), 'E erreurAuthLisible est exportée par App.jsx');

for (const v of verts) console.log('✓ ' + v);
for (const r of rouges) console.log('✗ ' + r);
console.log(rouges.length ? `\n✗ audit-accueil-parfait : ${rouges.length} rouge(s)` : `\n✓ audit-accueil-parfait : ${verts.length} contrôles`);
process.exit(rouges.length ? 1 : 0);
