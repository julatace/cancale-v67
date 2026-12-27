// AUDIT « UN INCONNU ARRIVE » (27 déc., ouverture) : node scripts/audit-nouveau-client.cjs [--mutation]
//  N1 « Vérifie ton e-mail » : une adresse DÉJÀ inscrite ne reçoit rien (réponse neutre du service) ⇒ la porte « J'ai déjà un compte »
//     est là, dite à TOUS ceux qui viennent de créer (rien n'est révélé), et l'explication sous « Pourquoi ? ».
//  N2 retour de Stripe : abandonné ⇒ « rien n'a été prélevé » ; payé ⇒ dit tout de suite, puis relu jusqu'à 3 min.
//  N3 un écran de sommes fermé NOMME chaque cadenas. N4 une extension jamais vue n'est pas « éteinte ».
//  N6 la bienvenue, « Tu vends où ? » et « D'autres sites » n'offrent que les sites OUVERTS (Leboncoin et Vestiaire « arrivent bientôt »).
//  N7 aucun compte relié : « Ma semaine » ne dit pas « Vendu 0 € », Favoris ne montre pas de squelette sans fin.
//  N8 9,99 € Vinted, aucun compte relié : la carte mène à INSTALLER l'extension.
//  N5 l'accueil ne dit compter les visites que si la mesure tourne.
'use strict';
const fs = require('fs'), path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const F = { code: 'src/codeEmail/CodeEmail.jsx', cx: 'src/ecrans/Connexion.jsx', rg: 'src/ecrans/Reglages.jsx', cf: 'src/abonnement/ChiffreFerme.jsx', vo: 'src/etatExtension/VoyantExtension.jsx', ac: 'src/Accueil.jsx',
  as: 'src/premiersPas/AccueilSites.jsx', dm: 'src/parcoursNouveau/Demarrage.jsx', ad: 'src/aDistance/EcranADistance.jsx', ms: 'src/ecrans/MaSemaine.jsx', cp: 'src/ecrans/Comptabilite.jsx', oe: 'src/abonnement/OffreExtensionSeule.jsx' };
const etat = () => Object.fromEntries(Object.entries(F).map(([k, f]) => [k, lire(f)]));
function juger(x, bavard) {
  let ko = 0; const dit = (bon, quoi) => { if (!bon) ko++; if (bavard) console.log(`${bon ? '✅' : '❌'} ${quoi}`); };
  dit(/onDejaCompte \? <p[^\n]*onClick=\{onDejaCompte\}/.test(x.code) && /tr\('code\.dejaInscrit'\)/.test(x.code), 'N1 l’écran du code a sa porte « déjà un compte »');
  dit(/onDejaCompte=\{vientDeCreer \? \(\) => \{ setNeedConfirm\(false\)/.test(x.cx), 'N1 elle ramène à la connexion, après toute création');
  dit(/RETOUR_ABONNEMENT === 'annule' \? [^\n]*tr\('abo\.retour\.annule'\)/.test(x.rg) && (x.rg.match(/\{noteRetour\}|: noteRetour\}/g) || []).length === 2, 'N2 paiement abandonné : dit sur l’offre et sur l’abonnement terminé');
  dit(/i < 18 && !mort/.test(x.rg) && /phrase=\{RETOUR_ABONNEMENT === 'merci' \? tr\('abo\.retour\.merci'\)/.test(x.rg), 'N2 payé : dit pendant la lecture, relu tant que le webhook tarde');
  dit(/data-calcul-nom=""[^\n]*\{tr\(mot\)\}/.test(x.cf), 'N3 chaque cadenas est nommé');
  dit(/e\.vuAt \? 'voy\.etat\.eteint' : 'voy\.etat\.jamais'/.test(x.vo), 'N4 jamais vue ⇒ « pas encore reliée »');
  dit(/\{MESURE_AUDIENCE \? <span[^\n]*accueil\.pied\.audience/.test(x.ac), 'N5 l’audience n’est dite que si elle est comptée');
  dit(/const SITES_ACCUEIL = SITES_TOUS\.filter\(\(s\) => estPropose\(s\)\);/.test(x.as), 'N6 la bienvenue : les sites ouverts seulement');
  dit(/const offerts = parmiProposes\(SITES_PARCOURS, /.test(x.dm) && /\{offerts\.map\(\(s\) => \(/.test(x.dm) && !/\{SITES_PARCOURS\.map/.test(x.dm), 'N6 « Tu vends où ? » : un site fermé ne se coche pas');
  dit(/sites=\{parmiProposes\(sitesAAjouter\(/.test(x.ad), 'N6 « D’autres sites » : jamais un site fermé');
  dit(/if \(sansCompte\) return <div data-ms-sans-compte/.test(x.ms), 'N7 Ma semaine sans compte : « Relie ton premier compte »');
  dit(/zoneMessages==='favoris' && aucunCompteNeuf\(\) !== true &&/.test(x.cp) && /'pc\.vide\.favoris'/.test(x.cp), 'N7 Favoris sans compte : une carte, aucun squelette');
  dit(/aInstaller = useAucunCompte\(\) === true && !ebay/.test(x.oe) && /data-offre-app-installer="" onClick=\{allerExtension\}/.test(x.oe) && /!aInstaller \? <a[^\n]*data-offre-app-extension/.test(x.oe), 'N8 9,99 € sans compte relié : « Installer l’extension », jamais « Ouvrir » ce qui n’est pas là');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = [`src/i18n/langues/${l}.js`, `src/i18n/langues/${l}/offres2025.js`, `src/i18n/langues/${l}/calculsOffre.js`, `src/i18n/langues/${l}/etatExtension.js`].map(lire).join('\n');
    const m = ['code.dejaInscrit', 'abo.retour.merci', 'abo.retour.annule', 'calculs.case.benefice', 'calculs.case.declarer', 'calculs.case.marge', 'voy.etat.jamais'].filter((k) => !t.includes(`"${k}": "`));
    if (m.length) dit(false, `${l} : clés absentes ${m.join(', ')}`);
  }
  return ko;
}
const ko = juger(etat(), true);
let rate = 0;
if (process.argv.includes('--mutation')) for (const [k, a, b] of [['code', 'onDejaCompte ? <p className', 'false ? <p className'], ['cx', 'onDejaCompte={vientDeCreer', 'onX={vientDeCreer'], ['rg', "RETOUR_ABONNEMENT === 'annule'", 'false'], ['rg', 'i < 18', 'i < 0'], ['cf', '{tr(mot)}</div>', '</div>'], ['vo', "e.vuAt ? 'voy.etat.eteint'", "true ? 'voy.etat.eteint'"], ['ac', '{MESURE_AUDIENCE ?', '{true ?'],
  ['as', '.filter((s) => estPropose(s))', '.slice()'], ['dm', 'parmiProposes(SITES_PARCOURS, ', '((l) => l)(SITES_PARCOURS, '], ['ad', 'parmiProposes(sitesAAjouter(', '((l) => l)(sitesAAjouter('], ['ms', 'if (sansCompte)', 'if (false)'], ['cp', 'aucunCompteNeuf() !== true &&', ''], ['oe', 'useAucunCompte() === true && !ebay', 'false']]) {
  const x = etat(); x[k] = x[k].replace(a, b); const v = juger(x, false) > 0; if (!v) rate++; console.log(`${v ? '✅' : '❌'} mutation ${k} : ${a.slice(0, 40)}`);
}
console.log(ko || rate ? '❌ audit-nouveau-client' : '✅ audit-nouveau-client : tout est vert');
process.exit(ko || rate ? 1 : 0);
