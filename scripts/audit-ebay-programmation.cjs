// ════════════════════════════════════════════════════════════════════════════
//  PROGRAMMER UNE ANNONCE eBAY DEPUIS « NOUVEL ARTICLE » (23 déc. 2026) — EXÉCUTE src/ebay/programmationEbay.js
//  Julien : « si eBay facture la programmation, autant que ce soit VRM qui le fasse ».
//    1 eBay programme seulement si c'est GRATUIT : frais lus à 0, ou site vérifié gratuit (FR, DE, US, avec la source) ;
//      frais lus > 0 ou pas su ⇒ VRM publie lui-même ; > 3 semaines ⇒ gardée par VRM ; < 15 min / passé ⇒ refus
//    2 une « prévue » : attendre, envoyer programmée dans la fenêtre (gratuit seulement), publier à l'heure
//    3 l'heure de Paris (heure d'été / d'hiver) aller-retour
//    4 le câblage : Nouvel article passe l'heure ; la route renvoie le site ; jamais de programmation payante sans lui
//  `--src chemin` · `--mutation=<nom>|toutes` ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const PE = 'src/ebay/programmationEbay.js', EB = 'src/ecrans/Ebay.jsx';
const MUTATIONS = {
  payantChezEbay: [PE, "  return { chemin: gratuit === true ? 'ebay' : 'vrm', gratuit, source };", "  return { chemin: gratuit === false ? 'vrm' : 'ebay', gratuit, source };"],
  pasSuGratuit: [PE, "  const gratuit = lu != null ? lu <= 0.004 : verifie ? true : null;", "  const gratuit = lu != null ? lu <= 0.004 : true;"],
  sansTropTot: [PE, "  if (t - maintenant < MIN_MS) return { chemin: 'maintenant', refus: 'trop-tot', gratuit: null };\n", ''],
  sansHorizon: [PE, "  if (t - maintenant > MAX_MS) return { chemin: 'plus-tard', gratuit, source };\n", ''],
  prevuePayanteProgrammee: [PE, "  if (gratuit === true && t - maintenant <= MAX_MS", "  if (gratuit !== false && t - maintenant <= MAX_MS"],
  vrmChezEbay: [EB, "    if (chemin !== 'ebay') {", "    if (chemin === 'plus-tard') {"],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : MUT.split(',');
  let rouges = 0;
  for (const nom of noms) {
    const [f, avant, apres] = MUTATIONS[nom] || [];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ebayprog-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'api'), { recursive: true }); fs.copyFileSync(path.join(RACINE, 'api', 'ebay.js'), path.join(tmp, 'api', 'ebay.js'));
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
    const cible = path.join(tmp, f); const t = fs.readFileSync(cible, 'utf8');
    if (!t.includes(avant)) { console.log(`❓ ${nom} : texte introuvable`); continue; }
    fs.writeFileSync(cible, t.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${rouges}/${noms.length} mutations rouges`);
  process.exit(rouges === noms.length ? 0 : 1);
}
let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || det == null ? '' : ' — ' + JSON.stringify(det).slice(0, 300)}`); };
(async () => {
  let P;
  try { P = await import(path.join(RACINE, PE)); } catch (e) { dit(false, 'src/ebay/programmationEbay.js se charge', e.message); console.log(`\n❌ audit-ebay-programmation : ${ko} rouge(s)`); process.exit(1); }
  const T0 = Date.parse('2026-12-24T10:00:00Z'), H = 3600e3, J = 86400e3;
  const c = (o) => P.cheminProgrammation({ maintenant: T0, ...o });
  dit(c({ ms: T0 + 2 * H, fraisProgrammation: 0, site: 'EBAY_GB' }).chemin === 'ebay' && c({ ms: T0 + 2 * H, fraisProgrammation: null, site: 'EBAY_FR' }).chemin === 'ebay'
    && c({ ms: T0 + 2 * H, fraisProgrammation: null, site: 'EBAY_DE' }).chemin === 'ebay' && c({ ms: T0 + 2 * H, fraisProgrammation: null, site: 'EBAY_US' }).chemin === 'ebay',
    '1 gratuit ⇒ eBay programme : frais lus à 0 (tout site), ou site vérifié gratuit sur sa page officielle (FR, DE, US)');
  dit(c({ ms: T0 + 2 * H, fraisProgrammation: 0.1, site: 'EBAY_FR' }).chemin === 'vrm' && c({ ms: T0 + 2 * H, fraisProgrammation: null, site: 'EBAY_GB' }).chemin === 'vrm'
    && c({ ms: T0 + 2 * H, fraisProgrammation: null, site: '' }).chemin === 'vrm',
    '1 frais lus > 0 (même sur un site « gratuit » : ce qu’eBay dit gagne) ou pas su (GB, IT, ES, site inconnu) ⇒ VRM publie lui-même');
  dit(c({ ms: T0 + 25 * J, site: 'EBAY_FR' }).chemin === 'plus-tard' && c({ ms: T0 + 5 * 60e3 }).refus === 'trop-tot' && c({ ms: T0 - H }).refus === 'passe' && c({ ms: null }).chemin === 'maintenant',
    '1 au-delà de 3 semaines ⇒ gardée par VRM ; moins de 15 min ⇒ « trop tôt » ; passé ⇒ refus ; sans heure ⇒ maintenant');
  dit(Object.values(P.GRATUITE_VERIFIEE).every((l) => l.length && l.every((u) => /^https:\/\/www\.ebay\.(fr|de|com)\/help\//.test(u))) && !('EBAY_GB' in P.GRATUITE_VERIFIEE) && !('EBAY_IT' in P.GRATUITE_VERIFIEE),
    '1 la table de gratuité porte ses sources officielles ; les sites non vérifiés n’y sont pas');
  const g = (o) => P.gestePrevue({ maintenant: T0, ...o });
  dit(g({ ms: T0 + 25 * J, gratuit: true }) === 'attendre' && g({ ms: T0 + 10 * J, gratuit: true }) === 'programmer' && g({ ms: T0 + 10 * J, gratuit: null }) === 'attendre'
    && g({ ms: T0 + 10 * J, gratuit: false }) === 'attendre' && g({ ms: T0 + 30e3, gratuit: false }) === 'publier' && g({ ms: T0 - H, gratuit: true }) === 'publier',
    '2 prévue : hors fenêtre ⇒ attendre ; dans la fenêtre ET gratuit ⇒ envoyée programmée ; payant / pas su ⇒ VRM attend l’heure puis publie');
  const ete = P.msDepuisSaisieParis('2026-07-14T19:00'), hiver = P.msDepuisSaisieParis('2026-12-28T19:00');
  dit(ete === Date.parse('2026-07-14T17:00:00Z') && hiver === Date.parse('2026-12-28T18:00:00Z') && P.saisieParisDepuisMs(hiver) === '2026-12-28T19:00' && P.msDepuisSaisieParis('n’importe') === null,
    '3 l’heure de Paris : 19 h l’été = 17 h UTC, l’hiver = 18 h UTC ; aller-retour exact ; illisible ⇒ null', [ete, hiver]);
  const src = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
  const EBS = src(EB), P2 = src('src/publier/PublierDeuxSites.jsx'), API = src('api/ebay.js');
  dit(/heure: heureE \} : \{\}\) \}\)/.test(P2) && /<React\.Fragment key="q">\{QuandEbay\(\)\}<\/React\.Fragment>/.test(P2) && /function QuandEbay\(\)/.test(P2) && /SuiviHeureEbay/.test(P2) && /annulerHeureEbay/.test(P2) && /changerHeureEbay/.test(P2),
    '4 Nouvel article : « Maintenant / Programmer », l’heure passée à la publication, « Programmée / Prévue » avec Modifier, Publier maintenant, Annuler');
  dit(/marche: marcheCourant\(\)\.marketplace/.test(API) && /fraisProgrammation: fp, site: String\(v0\.j\.marche/.test(EBS) && /scheduleTime: quandIso, item: b\.item/.test(EBS) && /traiterPrevuesEbay\(\)\.catch/.test(EBS) && /if \(chemin !== 'ebay'\) \{\s*const w = await modifierBrouillonsEbay[^\n]*prevu: \{ ms/.test(EBS),
    '4 la vérification d’eBay donne le site et le frais de programmation ; la programmation part avec SON heure ; les prévues sont relues');
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-programmation : ${n - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
