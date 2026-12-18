// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA POLITIQUE DE CONFIDENTIALITÉ NOMME LES VRAIS SOUS-TRAITANTS
//        node scripts/audit-confidentialite-sous-traitants.cjs [--mutation]
//  (18 déc., revue de lancement n°9) Manquaient Brevo (envoi des e-mails), ImprovMX (réception @vrm.center),
//  Gmail (boîte de contact, relais des e-mails transférés), GitHub (copie chiffrée des sauvegardes) ; et la page
//  disait Vercel Web Analytics actif « depuis le 1er déc. » alors qu'il n'a jamais été allumé sur Vercel.
//   C1 le tableau des sous-traitants (public/legal/confidentialite.html §4) nomme chacun des services RÉELS ;
//   C2 la mesure d'audience : MESURE_AUDIENCE (src/accueil-reglages.js) décide ; éteinte ⇒ ni la politique ni la
//      page des cookies ne la présentent comme active, et l'app ne charge pas public/stats.js ; allumée ⇒ la
//      politique la nomme (le contraire serait une collecte non dite).
//  --mutation : chaque règle rougit sur une copie affaiblie (rien n'est écrit).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return ''; } };
const etat = () => ({ conf: lire('public/legal/confidentialite.html'), cookies: lire('public/legal/cookies.html'), reglages: lire('src/accueil-reglages.js'), main: lire('src/main.jsx') });

// [nom affiché, motif cherché dans une ligne du tableau, à quoi il sert]
const REELS = [
  ['Supabase', /<td>Supabase Inc\.<\/td>/, 'base, authentification, fichiers'],
  ['Vercel', /<td>Vercel Inc\.<\/td>/, 'hébergement, fonctions serveur'],
  ['Stripe', /<td>Stripe Payments Europe Ltd\.<\/td>/, 'paiement'],
  ['Brevo', /<td>Brevo\b[^<]*<\/td><td>[^<]*e-mails/i, 'envoi des e-mails (SMTP de VRM et de l’authentification)'],
  ['ImprovMX', /<td>ImprovMX<\/td><td>[^<]*@vrm\.center/, 'réception des e-mails @vrm.center (MX)'],
  ['Gmail', /<td>Google LLC \(Gmail\)<\/td>/, 'boîte de contact, relais des e-mails transférés'],
  ['GitHub', /<td>GitHub Inc\.<\/td><td>[^<]*sauvegarde/i, 'copie chiffrée des sauvegardes'],
];

function juger(x, bavard = true) {
  let ko = 0;
  const dit = (bon, quoi, detail) => { if (!bon) ko++; if (bavard) console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && detail ? ' — ' + detail : ''}`); };
  const a = x.conf.indexOf('<h2>4.'), b = x.conf.indexOf('</table>', a);
  const tableau = a >= 0 && b > a ? x.conf.slice(a, b) : '';
  dit(!!tableau, 'C1 le tableau des sous-traitants (§4) est trouvé');
  for (const [nom, motif, role] of REELS) dit(motif.test(tableau), `C1 ${nom} (${role}) est nommé`);
  const m = /export const MESURE_AUDIENCE\s*=\s*(true|false)\s*;/.exec(x.reglages);
  dit(!!m, 'C2 MESURE_AUDIENCE est posée dans src/accueil-reglages.js');
  const allumee = m && m[1] === 'true';
  const confDit = /Web Analytics/i.test(tableau);
  const cookiesDit = /compte les pages vues[^<]*<b>Vercel Web Analytics<\/b>|Web Analytics<\/b>, servi par/i.test(x.cookies);
  const main = x.main.replace(/\/\/.*$/gm, '');
  const gardee = /if \(MESURE_AUDIENCE && window\.location\.hostname === 'vrm\.center'\) \{ const st = document\.createElement\('script'\); st\.src = '\/stats\.js'/.test(main)
    && /import \{ MESURE_AUDIENCE \} from '\.\/accueil-reglages\.js';/.test(main);
  dit(gardee, 'C2 l’app ne charge public/stats.js que sous MESURE_AUDIENCE');
  if (allumee) dit(confDit && cookiesDit, 'C2 mesure allumée ⇒ la politique et la page des cookies la nomment');
  else dit(!confDit && !cookiesDit, 'C2 mesure éteinte ⇒ ni la politique ni les cookies ne la disent active', `politique : ${confDit}, cookies : ${cookiesDit}`);
  dit(!/Vercel Web Analytics/i.test(x.conf) || allumee, 'C2 « Vercel Web Analytics » absent de la politique tant qu’il est éteint');
  return ko;
}

const MUTATIONS = {
  'Brevo oublié': (x) => { x.conf = x.conf.replace(/<tr><td>Brevo[^\n]*\n/, ''); },
  'GitHub oublié': (x) => { x.conf = x.conf.replace(/<tr><td>GitHub Inc\.[^\n]*\n/, ''); },
  'ImprovMX oublié': (x) => { x.conf = x.conf.replace(/<tr><td>ImprovMX[^\n]*\n/, ''); },
  'Analytics remis éteint': (x) => { x.conf = x.conf.replace('<tr><td>Supabase Inc.', '<tr><td>Vercel Inc. (Web Analytics)</td><td>Mesure d’audience</td><td>—</td><td>—</td></tr>\n<tr><td>Supabase Inc.'); },
  'script chargé sans condition': (x) => { x.main = x.main.replace('if (MESURE_AUDIENCE && window.location.hostname', 'if (window.location.hostname'); },
  'allumée sans le dire': (x) => { x.reglages = x.reglages.replace('export const MESURE_AUDIENCE = false;', 'export const MESURE_AUDIENCE = true;'); },
};

console.log('── audit-confidentialite-sous-traitants');
const ko = juger(etat());
console.log(ko ? `❌ audit-confidentialite-sous-traitants : ${ko} rouge(s)` : '✅ audit-confidentialite-sous-traitants : tout est vert');
if (process.argv.includes('--mutation')) {
  let vues = 0;
  for (const [nom, f] of Object.entries(MUTATIONS)) {
    const x = etat(); const avant = JSON.stringify(x); f(x);
    const k = JSON.stringify(x) !== avant ? juger(x, false) : 0;
    console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${k} rouge(s)`); if (k) vues++;
  }
  const toutes = vues === Object.keys(MUTATIONS).length;
  console.log(toutes ? '✅ chaque mutation est vue' : '❌ une mutation passe inaperçue');
  process.exit(ko || !toutes ? 1 : 0);
}
process.exit(ko ? 1 : 0);
