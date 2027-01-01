#!/usr/bin/env node
// audit-ventes-pas-relues (11 déc., urgence ventes) — une ancienne lecture de la liste des ventes ne passe jamais pour à jour.
// Vu en production : la liste des ventes du compte principal pas relue depuis trois semaines, ses ventes récentes connues
// par e-mail seulement, « Dernières ventes » montrée comme à jour. La règle (src/ventes/ventesPasRelues.js) nomme le compte
// dont la liste est PROUVÉE en retard ; Ventes (téléphone et ordinateur) et « Dernières ventes » d'Aujourd'hui le disent.
//   P1  une vente e-mail APRÈS la dernière lecture ⇒ le compte est nommé, avec la date de lecture et le nombre ;
//   P2  une vente e-mail AVANT la lecture, ou d'un autre compte ⇒ rien (jamais une absence, jamais deviné) ;
//   P3  annonces relues > 1 h après les ventes ⇒ nommé ; < 1 h ⇒ rien ; sans date de lecture ⇒ rien (« pas su ») ;
//   P4  un compte écarté par son choix ⇒ rien ; le plus ancien d'abord ;
//   P5  branché : Comptabilite calcule `ventesPasReluesL`, le passe au modèle de Ventes et à « Dernières ventes » ; les
//       trois rendus montent `NoteVentesPasRelues` ; les textes passent par tr() (5 langues).
//   M   MUTATIONS : (a) la date de lecture ignorée, (b) la règle muette — chacune doit rendre l'audit rouge.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const os = require('os');
const racine = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');

async function charger(mutation) {
  let src = lire('src/ventes/ventesPasRelues.js');
  const fc = pathToFileURL(path.join(racine, 'src/fraicheurComptes.js')).href;
  src = src.replace("from '../fraicheurComptes.js'", `from '${fc}'`);
  if (mutation === 'date') src = src.replace('t <= lu', 'false');
  if (mutation === 'muette') src = src.replace('return out.sort(', 'return [].sort(');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vpr-')), 'r.mjs');
  fs.writeFileSync(f, src);
  return import(pathToFileURL(f).href);
}

async function juger(mutation) {
  const { ventesPasRelues } = await charger(mutation);
  let ko = 0; const ok = (c, m) => { if (!c) { ko++; if (!mutation) console.log('  ✗ ' + m); } };
  const H = 3600000, J = 24 * H;
  const lu = Date.UTC(2026, 10, 21, 10), auj = Date.UTC(2026, 11, 11, 17);
  const A = { vinted_user_id: '111', login: 'compte-a' }, B = { vinted_user_id: '222', login: 'compte-b' }, C = { vinted_user_id: '333', login: 'compte-c' };
  const mail = (acc, t) => ({ _venteEmail: true, _acc: acc, _t: t, transaction_id: 'x' + t });
  // P1
  let r = ventesPasRelues({ comptes: [A, B], lectures: { 111: lu, 222: auj - H }, ventesEmail: [mail(A, auj - 2 * H), mail(A, auj - 3 * H)] });
  ok(r.length === 1 && r[0].uid === '111' && r[0].lu === lu && r[0].nEmail === 2 && r[0].nom === 'compte-a', 'P1 : le compte en retard pas nommé (ou mal daté)');
  // P2
  r = ventesPasRelues({ comptes: [A, B], lectures: { 111: lu, 222: auj - H }, ventesEmail: [mail(A, lu - J), mail(B, auj - 2 * H)] });
  ok(r.length === 0, 'P2 : une vente e-mail antérieure à la lecture (ou lue depuis) a fait dire « pas relue »');
  ok(ventesPasRelues({ comptes: [A], lectures: { 111: lu } }).length === 0, 'P2 : sans preuve, un compte qui ne vend pas a été dit en retard');
  // P3
  r = ventesPasRelues({ comptes: [A], lectures: { 111: lu }, annonces: { 111: lu + 2 * H } });
  ok(r.length === 1 && r[0].nEmail === 0, 'P3 : annonces relues plus d\'une heure après les ventes, pas dit');
  ok(ventesPasRelues({ comptes: [A], lectures: { 111: lu }, annonces: { 111: lu + 30 * 60000 } }).length === 0, 'P3 : 30 min d\'écart ont fait dire « pas relue »');
  ok(ventesPasRelues({ comptes: [A], lectures: {}, ventesEmail: [mail(A, auj)] }).length === 0, 'P3 : sans date de lecture, un retard a été affirmé');
  // P4
  ok(ventesPasRelues({ comptes: [A], lectures: { 111: lu }, ventesEmail: [mail(A, auj)], ecarte: (u) => u === '111' }).length === 0, 'P4 : un compte écarté par son choix a été nommé');
  r = ventesPasRelues({ comptes: [C, A], lectures: { 111: lu, 333: lu + 5 * J }, ventesEmail: [mail(A, auj), mail(C, auj)] });
  ok(r.length === 2 && r[0].uid === '111', 'P4 : la plus ancienne lecture n\'est pas en tête');
  return ko;
}

(async () => {
  console.log('P1–P4 — la règle');
  let ko = await juger(null);
  console.log('P5 — branchée, traduite');
  const ok = (c, m) => { if (!c) { ko++; console.log('  ✗ ' + m); } };
  const CO = lire('src/ecrans/Comptabilite.jsx');
  // (1er janv.) UN calcul (`calculerPasRelues`), lu par la liste ET par ce qui la refait quand une date de lecture arrive : sans ce second,
  // « ventes pas à jour » disparaissait après un rechargement.
  ok(/const calculerPasRelues = \(\) => ventesPasRelues\(/.test(CO) && /const ventesPasReluesL = useMemo\(\(\) => \{ const l = calculerPasRelues\(\);/.test(CO), 'Comptabilite ne calcule pas ventesPasReluesL');
  ok(/const pasReluesSelon = useSelonCaptures\(\(\) => calculerPasRelues\(\)/.test(CO) && /\bpasReluesSelon\]\);/.test(CO), 'ventesPasReluesL n’est pas refait quand une date de lecture arrive');
  // (11 déc.) les comptes nommés sont publiés pour le robot (une seule voix) : avant la peinture, puis après le rendu.
  ok(/publierPasRelues\(l, \{ silencieux: true \}\)/.test(CO) && /useEffect\(\(\) => \{ publierPasRelues\(ventesPasReluesL\); \}, \[ventesPasReluesL\]\)/.test(CO), 'Comptabilite ne publie pas les comptes nommés au robot');
  ok(/pasRelues: voitSite\('vinted'\) \? ventesPasReluesL/.test(CO), 'le modèle de Ventes ne porte pas pasRelues');
  ok(/return \{ etat: 'lu', lignes, pasRelues: ventesPasReluesL \}/.test(CO), '« Dernières ventes » ne porte pas pasRelues');
  ok((CO.indexOf('const ventesPasReluesL') > CO.indexOf('const accNameOf = ')), 'ventesPasReluesL lu avant accNameOf (piège TDZ, §4.6)');
  ok((lire('src/natif/ecrans/Ventes.jsx').match(/<NoteVentesPasRelues liste=\{m\.pasRelues\}/g) || []).length >= 2, 'Ventes (téléphone) ne monte pas la note');
  ok(/<NoteVentesPasRelues liste=\{m\.pasRelues\}/.test(lire('src/natif/ecrans/VentesBureau.jsx')), 'Ventes (ordinateur) ne monte pas la note');
  ok((lire('src/natif/ecrans/Aujourdhui.jsx').match(/<NoteVentesPasRelues liste=\{ventes\.pasRelues\}/g) || []).length >= 2, '« Dernières ventes » ne monte pas la note');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/ongletsV3.js`);
    for (const k of ['vpr.ligne', 'vpr.autres', 'vpr.titre', 'vpr.texte', 'vpr.email', 'vpr.geste']) ok(t.includes(`"${k}"`), `${l} : clé ${k} absente`);
  }
  console.log('M — mutations');
  for (const m of ['date', 'muette']) { const k = await juger(m); ok(k > 0, `mutation « ${m} » restée verte : l'audit ne prouve rien`); console.log(`  mutation ${m} : ${k ? 'rouge (' + k + ')' : '✗ verte'}`); }
  console.log(ko ? `\n✗ ${ko} écart(s)` : '\n✓ audit-ventes-pas-relues : vert');
  process.exit(ko ? 1 : 0);
})();
