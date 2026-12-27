#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'AFFILIATION : LES RÉGLAGES EN UN ENDROIT, LES ENGAGEMENTS ÉCRITS (23 déc. 2026)
//  node scripts/audit-affiliation.cjs            (le contrôle)
//  node scripts/audit-affiliation.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//  Les règles d'argent sont jugées EXÉCUTÉES par scripts/bancs/affiliation-serveur.cjs ; ici, ce qu'un banc ne peut pas
//  servir : que chaque chiffre décidé par Julien n'existe qu'à UN endroit, que le créateur passe à l'offre complète le
//  jour où elle s'ouvre, que les mots promis sont écrits (règlement, CGV, e-mails en 5 langues) et que rien n'est en clair.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansComm = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + String(d).slice(0, 200) : '')); };
const MUTATIONS = {
  'seuil-en-dur': ['api/_lib/partenaires-suivi.js', 'export const SEUIL_DEFAUT_CENTIMES = REGLAGES_AFFILIATION.seuilVersementCentimes', 'export const SEUIL_DEFAUT_CENTIMES = 5000'],
  'delai-en-dur': ['api/_lib/partenaires-regle.js', 'export const DELAI_DUE_JOURS = REGLAGES_AFFILIATION.delaiDueJours;', 'export const DELAI_DUE_JOURS = 30;'],
  'createur-bloque-19-99': ['api/_lib/offres-serveur.js', '(illimiteOuvertAuxClients() ? PLAN_ILLIMITE : PLAN_PRO)', 'PLAN_PRO'],
  'mail-allemand-oublie': ['api/_lib/affiliation-mails.js', "    'aff.candOk.sujet': 'Willkommen im VRM-Creator-Programm',\n", ''],
  'page-seuil-faux': ['public/createurs.js', 'seuilEuros: 50,', 'seuilEuros: 30,'],
  'page-sans-allemand': ['public/createurs.js', "\n    de: {", "\n    xx: {"],
  'frais-au-createur': ['api/_lib/affiliation-reglages.js', "fraisACharge: 'vrm',", "fraisACharge: 'beneficiaire',"],
};
if (process.argv.includes('--prouve')) {
  let r = 0;
  for (const [nom, [f, a, b]] of Object.entries(MUTATIONS)) {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-aff-'));
    try {
      for (const d of ['api', 'public/legal', 'public/createurs.js', 'public/createurs.html', 'vercel.json', 'src/i18n', 'src/nouveautes.js', 'docs/passation']) { const s = path.join(RACINE, d); if (fs.existsSync(s)) fs.cpSync(s, path.join(base, d), { recursive: true }); }
      const c = path.join(base, f), t = fs.readFileSync(c, 'utf8');
      if (t.split(a).length !== 2) { console.log(`❌ mutation « ${nom} » → ancre introuvable`); continue; }
      fs.writeFileSync(c, t.split(a).join(b));
      const x = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: base } });
      const bon = x.status !== 0; if (bon) r++;
      console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? 'rouge' : 'RESTE VERTE'}`);
    } finally { fs.rmSync(base, { recursive: true, force: true }); }
  }
  console.log(`\n${r}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(r === Object.keys(MUTATIONS).length ? 0 : 1);
}
const reg = lire('api/_lib/affiliation-reglages.js');
for (const [cle, val] of [['attributionJours', '60'], ['pourcentParrain', '20'], ['pourcentCreateurDefaut', '20'], ['delaiDueJours', '30'], ['seuilVersementCentimes', '5000'], ['dureeMois', 'null'], ['createurMinClients', '1'], ['accesGratuitMois', '1'], ['fraisACharge', "'vrm'"]])
  dit(new RegExp(`\\b${cle}: ${val.replace(/[.*+?^${}()|[\]\\']/g, (m) => '\\' + m)},`).test(reg), `réglage en un endroit : ${cle} = ${val}`);
dit(/paliersCreateur: Object\.freeze\(\[Object\.freeze\(\{ actifs: 50, pourcent: 25 \}\), Object\.freeze\(\{ actifs: 200, pourcent: 30 \}\)\]\)/.test(reg), 'paliers créateurs 25 % (50 actifs) et 30 % (200) en un endroit');
const usages = [['api/_lib/partenaires-suivi.js', /SEUIL_DEFAUT_CENTIMES = REGLAGES_AFFILIATION\.seuilVersementCentimes/], ['api/_lib/parrainage-regle.js', /SEUIL_VIREMENT_CENTIMES = REGLAGES_AFFILIATION\.seuilVersementCentimes/], ['api/_lib/partenaires-regle.js', /DELAI_DUE_JOURS = REGLAGES_AFFILIATION\.delaiDueJours/], ['api/_lib/partenaires-regle.js', /POURCENTAGE_DECIDE = REGLAGES_AFFILIATION\.pourcentCreateurDefaut/], ['api/_lib/parrainage-regle.js', /POURCENT_PARRAIN = REGLAGES_AFFILIATION\.pourcentParrain/], ['api/_lib/partenaires-suivi.js', /ACCES_MOIS_DEFAUT = REGLAGES_AFFILIATION\.accesGratuitMois/]];
for (const [f, re] of usages) dit(re.test(sansComm(lire(f))), `${f} lit le réglage (aucun chiffre recopié)`, String(re));
dit(/const planPaye = createur === true \? \(illimiteOuvertAuxClients\(\) \? PLAN_ILLIMITE : PLAN_PRO\) : planBase;/.test(sansComm(lire('api/_lib/offres-serveur.js'))), 'créateur accepté : l’offre complète (24,99 €) dès qu’elle s’ouvre aux clients, tout ce qui est ouvert d’ici là');
const mails = lire('api/_lib/affiliation-mails.js');
for (const l of ['fr', 'en', 'es', 'it', 'de']) for (const k of ['aff.releve.sujet', 'aff.echec.sujet', 'aff.j7.sujet', 'aff.j0.sujet', 'aff.candOk.sujet', 'aff.candNon.sujet']) {
  const bloc = mails.split(new RegExp(`\\n  ${l}: \\{`))[1] || '';
  dit(bloc.split(/\n  [a-z]{2}: \{/)[0].includes(`'${k}'`), `e-mail ${k} en ${l}`);
}
dit(/24,99/.test(mails.split(/\n  en: \{/)[0]) && /€24\.99/.test(mails), 'e-mails : « offre complète, valeur 24,99 €/mois »');
const iban = sansComm(lire('api/_lib/affiliation-iban.js'));
dit(/aes-256-gcm/.test(iban) && !/console\.log/.test(iban), 'IBAN : chiffré AES-256-GCM, jamais écrit au journal du serveur');
const route = sansComm(lire('api/_lib/affiliation-route.js'));
dit(!/iban: o\.iban/.test(route.split("if (action === 'iban-voir')")[0]), 'l’IBAN en entier n’est rendu que par « iban-voir » (Julien seul)');
// La page publique /createurs : ses chiffres = les réglages ; 5 langues ; aucune ligne de script en ligne (CSP).
const page = lire('public/createurs.js'), html = lire('public/createurs.html');
const num = (cle) => { const m = reg.match(new RegExp(`\\b${cle}: (\\d+),`)); return m ? Number(m[1]) : NaN; };
dit(new RegExp(`pourcent: ${num('pourcentCreateurDefaut')}, seuilEuros: ${num('seuilVersementCentimes') / 100}, delaiJours: ${num('delaiDueJours')}, attributionJours: ${num('attributionJours')},`).test(page), '/createurs : 20 %, 50 €, 30 jours, 60 jours = les réglages');
dit(/palier1: \{ actifs: 50, pourcent: 25 \}, palier2: \{ actifs: 200, pourcent: 30 \}/.test(page), '/createurs : paliers = les réglages');
for (const l of ['fr', 'en', 'es', 'it', 'de']) {
  const bloc = (page.split(new RegExp(`\\n    ${l}: \\{`))[1] || '').split(/\n    [a-z]{2}: \{/)[0];
  dit(/regles: \[('[^']*', ){6}'[^']*'\]/.test(bloc) && /24[,.]99/.test(bloc) && /premier|first|primer|primo|ersten/i.test(bloc), `/createurs en ${l} : 7 règles, accès gratuit 24,99 € dès le premier client`);
}
dit(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html) && /<script src="\/createurs\.js"/.test(html), '/createurs : aucun script en ligne (CSP), un seul script servi par VRM');
dit(/"source": "\/createurs",\s*"destination": "\/createurs\.html"/.test(lire('vercel.json')), 'vercel.json sert /createurs');
console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s).`);
process.exit(ko ? 1 : 0);
