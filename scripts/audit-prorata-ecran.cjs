// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN DE « COMBIEN JE PAIE SI JE CHANGE ? » (26 déc. 2026, ro-prorata) — src/abonnement/apercuProrata.js
// ════════════════════════════════════════════════════════════════════════════
//  Rien n'est confirmé sans un montant LU ; le vrai changement part à la date et au montant de l'aperçu montré ; un aperçu de plus de
//  10 minutes, ou un montant qui a changé, est redemandé ; chaque phrase existe en 5 langues avec ses montants.
//  Le serveur : scripts/audit-prorata.cjs. Le dessin : scripts/bancs/apercu-prorata.cjs.
//    node scripts/audit-prorata-ecran.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const B = require('./_banc-abonnements.cjs');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
let ok = 0, ko = 0;
const dit = (c, t, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${t}${!c && d ? ' — ' + d : ''}`); };

(async () => {
  if (process.argv.includes('--mutation') || process.argv.includes('--prouve')) return muter();
  const M = await import('file://' + path.join(RACINE, 'src/abonnement/apercuProrata.js'));
  const MONTE = { sens: 'monte', plan: 'pro', planActuel: 'extension', dateProrata: 1000, valideS: 600, aujourdhui: 643, montantVu: 643, credit: 600, nouveau: 1243, solde: 0, reporte: 0, soldeReste: 0, prochain: { centimes: 1999, le: '2027-01-14T10:00:00Z', remise: 0 } };
  const DESC = { sens: 'descend', plan: 'extension', planActuel: 'pro', aujourdhui: 0, gardeJusquau: '2027-01-14T10:00:00Z', prochain: { centimes: 999, le: '2027-01-14T10:00:00Z', remise: 0 } };
  const rep = (code, j) => ({ ok: code < 300, status: code, json: async () => j });
  // Un faux serveur : la file de ses réponses ; `vus` : ce qui est parti.
  const jouer = async (reponses, { oui = true, horloge = [0] } = {}) => {
    const vus = [], demandes = []; let i = 0, t = 0;
    const r = await M.changerAvecApercu({ corps: { plan: 'pro' }, maintenant: () => horloge[Math.min(t++, horloge.length - 1)],
      chercher: async (u, o) => { vus.push(JSON.parse(o.body)); const x = reponses[i++]; if (!x) throw new Error('réseau'); return x; },
      demander: async (a, note) => { demandes.push({ a, note }); return typeof oui === 'function' ? oui(demandes.length) : oui; } });
    return { r, vus, demandes, vrais: vus.filter((v) => !v.apercu) };
  };
  const AP = (a) => rep(200, { ok: true, apercu: a });
  let x = await jouer([AP(MONTE), rep(200, { ok: true, effet: 'immediat', preleve: 643 })]);
  dit(x.r.ok && x.vus[0].apercu === true && !x.vus[0].cgv && x.vrais.length === 1 && x.vrais[0].dateProrata === 1000 && x.vrais[0].montantVu === 643 && x.vrais[0].cgv === true, 'P1 l’aperçu d’abord, puis le changement à SA date et à SON montant', JSON.stringify(x.vus));
  x = await jouer([AP(MONTE)], { oui: false });
  dit(x.r.annule && x.vrais.length === 0, 'P2 « Annuler » : rien ne part');
  for (const [nom, r] of [['Stripe muet', rep(502, { erreur: 'apercu', message: 'x' })], ['réponse vide', rep(200, { ok: true })], ['montant absent', AP({ ...MONTE, aujourdhui: null })], ['réseau coupé', null], ['montant de la suite absent', AP({ ...MONTE, prochain: { le: MONTE.prochain.le } })]]) {
    x = await jouer([r]);
    dit(x.r.ok === false && x.demandes.length === 0 && x.vrais.length === 0, `P3 aperçu impossible (${nom}) : aucune confirmation proposée, rien ne part`, JSON.stringify(x.r));
  }
  x = await jouer([AP(MONTE), AP({ ...MONTE, dateProrata: 2000, montantVu: 640, aujourdhui: 640 }), rep(200, { ok: true, effet: 'immediat' })], { horloge: [0, 11 * 60e3, 11 * 60e3, 11 * 60e3 + 5e3] });
  dit(x.r.ok && x.demandes.length === 2 && x.demandes[1].note === 'apercu-perime' && x.vrais.length === 1 && x.vrais[0].dateProrata === 2000, 'P4 onze minutes devant l’écran : relu et redemandé avant de payer', JSON.stringify(x.vus));
  x = await jouer([AP(MONTE), rep(409, { erreur: 'montant-change', apercu: { ...MONTE, montantVu: 343, aujourdhui: 343, solde: 300 } }), rep(200, { ok: true, effet: 'immediat' })], { oui: (n) => n === 1 });
  dit(x.r.annule && x.demandes.length === 2 && x.demandes[1].note === 'montant-change' && x.vrais.length === 1, 'P5 le montant a changé : le nouveau est montré, il peut refuser', JSON.stringify(x.demandes.map((d) => d.note)));
  x = await jouer([AP(MONTE), rep(402, { erreur: 'banque', descenteRemise: true })]);
  dit(x.r.ok === false && x.r.raison === 'banque' && x.r.j.descenteRemise === true, 'P6 la banque refuse : dit comme un refus de la banque');
  x = await jouer([AP(MONTE)]);
  dit(x.r.ok === false && x.r.raison === 'inconnu', 'P7 réponse perdue après le départ : « je ne sais pas », jamais « rien n’a changé »', JSON.stringify(x.r));
  const cle = (a) => (M.phraseApercu(a) || {}).cle;
  dit(cle(MONTE) === 'prorata.paye' && cle({ ...MONTE, aujourdhui: 0 }) === 'prorata.rien' && cle({ ...MONTE, prochain: null, arretLe: '2027-01-14' }) === 'prorata.payeArret' && cle(DESC) === 'prorata.descend' && cle({ ...DESC, planActuel: 'extension' }) === 'prorata.descendRythme' && cle({ sens: 'site', aujourdhui: 0, prochain: DESC.prochain }) === 'prorata.site', 'P8 la bonne phrase pour chaque cas');
  const l = M.lignesApercu({ ...MONTE, solde: 100, reporte: 0, aujourdhui: 543 });
  dit(l.reduce((s, y) => s + y.centimes, 0) === 543, 'P9 les lignes du détail s’additionnent en « à payer aujourd’hui »', JSON.stringify(l));
  // Les textes et le branchement.
  const T = {}; for (const lg of ['fr', 'en', 'es', 'it', 'de']) T[lg] = (await import('file://' + path.join(RACINE, `src/i18n/langues/${lg}/apercuProrata.js`))).default;
  const trous = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
  const cles = Object.keys(T.fr);
  dit(cles.length > 20 && ['en', 'es', 'it', 'de'].every((lg) => cles.every((k) => T[lg][k] && trous(T[lg][k]) === trous(T.fr[k]))) && ['fr', 'en', 'es', 'it', 'de'].every((lg) => /\.\.\.ecran_apercu_prorata/.test(lire(`src/i18n/langues/${lg}.js`))), 'P10 chaque phrase dans les 5 langues, avec les mêmes montants');
  const reg = lire('src/ecrans/Reglages.jsx').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  dit(/contenu: <ApercuProrata a=\{a\} x=\{e\} note=\{note\}\/>/.test(reg) && /contenu: <ApercuProrata a=\{ap\}/.test(reg) && /q\.contenu/.test(lire('src/App.jsx')), 'P11 le montant est DANS la confirmation (offre, rythme, site)');
  dit(/changerRythme\('annuel'\)\} data-rangee-formule="mensuel"/.test(reg) && /changerRythme\('mensuel'\)\} data-rangee-formule="annuel"/.test(reg) && !/fetch\('\/api\/compte\?mode=changer-plan'[^\n]*cgv: true/.test(reg), 'P12 au mois ⇄ à l’année passe par l’aperçu ; aucun changement d’offre ne part sans lui');
  dit(/e\.plan === 'illimite' && plan !== 'illimite'/.test(reg) && /plateforme: site/.test(reg), 'P13 de 24,99 € vers une offre à un site : le site est demandé, jamais deviné');
  console.log(`${ko ? '❌' : '✅'} audit-prorata-ecran : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-prorata-ecran : cassé —', e && e.stack || e); process.exit(1); });

function muter() {
  const P = 'src/abonnement/apercuProrata.js', rem = (a, b) => (t) => t.replace(a, b);
  const r = B.prouverMutations(__filename, RACINE, [
    ['un montant pas lu devient montrable', P, rem("typeof a !== 'object' || !entier(a.aujourdhui)", "typeof a !== 'object'")],
    ['un vieil aperçu part quand même', P, rem('* 1000) { lu', '* 1e9) { lu')],
    ['le nouveau montant est accepté à sa place', P, rem('if (!(await demander(a, note)))', 'if (!note && !(await demander(a, note)))')],
    ['la date de l’aperçu ne part pas', P, rem('dateProrata: a.dateProrata, ', '')],
    ['réponse perdue dite « rien n’a changé »', P, rem("raison: 'inconnu'", "raison: 'reseau'")],
    ['le crédit compté en plus', P, rem('centimes: -a.credit', 'centimes: a.credit')],
    ['le montant sorti de la confirmation', 'src/ecrans/Reglages.jsx', rem(', contenu: <ApercuProrata a={a} x={e} note={note}/>', '')],
  ]);
  if (r.length) { console.log('❌ mutations restées vertes : ' + r.join(' ; ')); process.exit(1); }
  console.log('✅ toutes les mutations sont vues'); process.exit(0);
}
