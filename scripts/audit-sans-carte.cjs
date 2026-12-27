// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : « SANS CARTE BANCAIRE » NE MENT JAMAIS (1er déc., accueil-public, passe conversion)
//    node scripts/audit-sans-carte.cjs [--mutation]
//  La page publique écrit « Sans carte bancaire » sous son bouton. C'est vrai tant que l'abonnement n'est
//  pas exigé : l'inscription ne passe par aucun paiement. Ce contrôle relie la phrase à ce qui la rend vraie :
//   C1 SANS_CARTE_BANCAIRE (src/accueil-reglages.js) est DÉRIVÉE d'ACCES_OFFERT (aucune valeur posée à part) ;
//   C2 la règle de la base (vrm_acces, dernière migration qui la définit) : sans réglage, l'abonnement n'est PAS
//      exigé (`coalesce(…, '0') = '1'`) — sinon un réglage absent rendrait la phrase fausse ;
//   C3 l'abonnement, quand il est pris, passe par Stripe Checkout (api/compte.js) : la carte y est demandée
//      (aucun `payment_method_collection: 'if_required'`) ⇒ « sans carte » ne vaut QUE tant que l'accès est offert ;
//   C5 (27 déc.) depuis le 20 déc. l'essai lui-même est sans carte (route du serveur) : la phrase le suit, prouvée par la route.
//   C4 la page n'écrit la phrase que sous la condition (`{SANS_CARTE_BANCAIRE && …}`), et la clé existe en 5 langues.
//  ⚠️ Le jour où Julien passe `abonnement_obligatoire` à '1' : ACCES_OFFERT = false (src/accueil-reglages.js) ; la phrase
//     reste vraie par l'essai sans carte. --mutation : chaque règle rougit sur une copie affaiblie (rien n'est écrit).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return ''; } };

function etat() {
  const migrations = fs.readdirSync(path.join(R, 'supabase', 'migrations')).filter((f) => /\.sql$/.test(f)).sort();
  const avecAcces = migrations.filter((f) => /function\s+public\.vrm_acces\b/i.test(lire(path.join('supabase', 'migrations', f))));
  return {
    reglages: lire('src/accueil-reglages.js'),
    migration: avecAcces.length ? lire(path.join('supabase', 'migrations', avecAcces[avecAcces.length - 1])) : '',
    nomMigration: avecAcces[avecAcces.length - 1] || '(aucune)',
    compte: lire('api/compte.js'),
    page: lire('src/Accueil.jsx'),
    dicos: ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}-accueil.js`)),
  };
}

function juger(x, bavard = true) {
  let ko = 0;
  const dit = (bon, quoi, detail) => { if (!bon) ko++; if (bavard) console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && detail ? ' — ' + detail : ''}`); };
  const sc = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const reg = sc(x.reglages);
  dit(/export const SANS_CARTE_BANCAIRE\s*=\s*ACCES_OFFERT\s*\|\|\s*ESSAI_SANS_CARTE\s*;/.test(reg), 'C1 SANS_CARTE_BANCAIRE est dérivée d’ACCES_OFFERT ou de l’essai sans carte (aucune valeur posée à part)', (/export const SANS_CARTE_BANCAIRE\s*=\s*([^;]+);/.exec(reg) || [])[1]);
  const m = sc(x.migration.replace(/--.*$/gm, ''));
  const regles = [...m.matchAll(/coalesce\(\(select r\.valeur from public\.vrm_reglages r where r\.cle = 'abonnement_obligatoire'\),\s*'(\d)'\)\s*=\s*'1'/g)].map((y) => y[1]);
  dit(regles.length > 0 && regles.every((v) => v === '0'), `C2 la base (${x.nomMigration}) : sans réglage, l’abonnement n’est pas exigé`, regles.join(',') || 'règle introuvable');
  const c = sc(x.compte);
  dit(/stripeApi\(\s*'POST',\s*'checkout\/sessions'/.test(c) && !/payment_method_collection\s*:\s*'if_required'/.test(c), 'C3 l’abonnement passe par Stripe Checkout, carte demandée : « sans carte » ne vaut que tant que l’accès est offert');
  // C5 (27 déc.) ESSAI_SANS_CARTE ne vaut que si le SERVEUR donne l'essai sans Stripe : sa route existe, la session de paiement n'en ouvre aucun.
  if (/export const ESSAI_SANS_CARTE\s*=\s*true\s*;/.test(reg)) dit(/mode === 'essai-sans-carte'\)\s*return[^\n]*routeEssaiSansCarte\(/.test(c) && /const avecEssai = false;/.test(c), 'C5 l’essai est vraiment sans carte : la route du serveur, aucun essai chez Stripe');
  const p = sc(x.page);
  dit(/\{SANS_CARTE_BANCAIRE && <li data-sans-carte-haut=""><Coche \/>\{tr\('accueil\.risque\.carte'\)\}/.test(p), 'C4 la page n’écrit « Sans carte bancaire » que sous SANS_CARTE_BANCAIRE');
  dit(x.dicos.every((d) => /"accueil\.risque\.carte": "[^"]+"/.test(d)), 'C4 la phrase existe dans les cinq langues');
  return ko;
}

const MUTATIONS = {
  'valeur posée à part': (x) => { x.reglages = x.reglages.replace(/export const SANS_CARTE_BANCAIRE\s*=[^;]+;/, 'export const SANS_CARTE_BANCAIRE = true;'); },
  'la base exige par défaut': (x) => { x.migration = x.migration.replaceAll("'abonnement_obligatoire'), '0') = '1'", "'abonnement_obligatoire'), '1') = '1'"); },
  'Stripe sans carte': (x) => { x.compte = x.compte.replace("stripeApi('POST', 'checkout/sessions'", "stripeApi('POST', 'checkout/sessions', { payment_method_collection: 'if_required' }"); },
  'essai repassé par Stripe': (x) => { x.compte = x.compte.replace('const avecEssai = false;', 'const avecEssai = true;'); },
  'phrase sans condition': (x) => { x.page = x.page.replace('{SANS_CARTE_BANCAIRE && <li data-sans-carte-haut=""', '{true && <li data-sans-carte-haut=""'); },
};

const mut = process.argv.includes('--mutation');
const ko = juger(etat());
console.log(ko ? `❌ audit-sans-carte : ${ko} rouge(s)` : '✅ audit-sans-carte : tout est vert');
if (mut) {
  let vues = 0;
  for (const [nom, f] of Object.entries(MUTATIONS)) { const x = etat(); f(x); const k = juger(x, false); console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${k} rouge(s)`); if (k) vues++; }
  const toutes = vues === Object.keys(MUTATIONS).length;
  console.log(toutes ? '✅ chaque mutation est vue' : '❌ une mutation passe inaperçue');
  process.exit(ko || !toutes ? 1 : 0);
}
process.exit(ko ? 1 : 0);
