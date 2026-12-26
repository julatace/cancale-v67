// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « mes-sites » (17 déc.) — « comment les utilisateurs vont savoir qu'il faut qu'ils se connectent à Leboncoin, eBay,
//  Vestiaire ? » (Julien). La règle pure src/mesSites/regle.js EXÉCUTÉE : l'état d'un site vient des lectures (jamais deviné,
//  « pas su » n'est ni « relié » ni « pas relié »), UN geste par rangée, l'entrée d'Aujourd'hui discrète (jamais avec les
//  premiers pas, jamais après son « × », jamais pendant une lecture). Puis le câblage : route, Menu, Aujourd'hui, premiers pas,
//  onglet d'un site pas relié ⇒ « Relier ».
//  `--prouve` : chaque mutation de la règle doit rendre ce contrôle rouge. `--arbre=<dossier>` : juger un autre arbre.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'passu-pasrelie': ["if (!Array.isArray(comptes)) return { site, etat: 'passu'", "if (!Array.isArray(comptes)) return { site, etat: 'pasrelie'"],
  'jamais-arouvrir': ['if (lu != null && maintenant - lu > A_RELIRE_MS)', 'if (false)'],
  'ebay-delie-relie': ["if (!actifs.length) return { site, etat: 'arelier'", "if (!actifs.length) return { site, etat: 'relie'"],
  'masque-ignore': ['if (reglage && typeof reglage === \'object\' && reglage.masque) return false;', ''],
  'lecture-montre': ["if (!etats || SITES_MES_SITES.some((s) => !etats[s] || etats[s].etat === 'lecture')) return false;", 'if (!etats) return false;'],
  'avec-premiers-pas': ['if (exemple || premiersPas) return false;', 'if (exemple) return false;'],
  'ext-ancienne-ok': ["return !e.version || cmp(e.version, faits.attendue) < 0 ? 'retard' : 'ok';", "return !e.version ? 'retard' : 'ok';"],
  'extension-passu-ouvrir': ["  if (ext !== 'ok') return { geste: 'extension', phrase: 'ms.p.extPasSu' };\n", ''],
  'ajour-devine': ["const age = (lu) => (lu == null ? null :", "const age = (lu) => (lu == null ? { cle: 'ms.s.ajour' } :"],
  'telephone-sous-ouvrir': ["  if (telephone) return { cle: 'ms.s.ordinateur' };\n", ''],
  'telephone-ouvrir': ["if (telephone) return { geste: 'extension', phrase: 'ms.p.ordinateur' };", ''],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; } };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

(async () => {
  let src = lire('src/mesSites/regle.js');
  dit(!!src, 'la règle existe : src/mesSites/regle.js');
  if (!src) fin();
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
    if (!src.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    src = src.replace(m[0], m[1]);
  }
  // Le seuil « à relire » : la VRAIE valeur de src/comptesLies.js (sa ligne recopiée telle quelle).
  const cl = lire('src/comptesLies.js') || '';
  const ligne = (cl.match(/^export const A_RELIRE_MS = [^\n]+$/m) || [])[0];
  dit(!!ligne, 'le seuil « à relire » vient de src/comptesLies.js (A_RELIRE_MS)');
  const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'mes-sites-'));
  fs.writeFileSync(path.join(dos, 'comptesLies.js'), (ligne || 'export const A_RELIRE_MS = 86400000;') + '\n');
  fs.mkdirSync(path.join(dos, 'mesSites'));
  fs.writeFileSync(path.join(dos, 'mesSites', 'regle.mjs'), src);
  const R = await import(pathToFileURL(path.join(dos, 'mesSites', 'regle.mjs')).href);
  const H = 3600e3, T = Date.UTC(2026, 11, 17, 12);

  // ── M1. L'état d'un site : trois états, jamais deviné
  const e = (site, o) => R.etatSite(site, { maintenant: T, ...o }).etat;
  dit(e('leboncoin', { comptes: undefined }) === 'lecture', 'M1 on lit encore ⇒ « en cours », ni relié ni pas relié');
  dit(e('leboncoin', { comptes: null }) === 'passu' && e('ebay', { comptes: null }) === 'passu', 'M1b lecture ratée ⇒ « pas su », jamais « pas relié »');
  dit(e('vestiaire', { comptes: [] }) === 'pasrelie', 'M1c lu et aucun compte ⇒ « pas relié »');
  dit(e('leboncoin', { comptes: [{ id: 'a', lu: T - 2 * H }] }) === 'relie', 'M1d un compte lu il y a 2 h ⇒ « relié »');
  dit(e('leboncoin', { comptes: [{ id: 'a', lu: T - 30 * H }] }) === 'arouvrir', 'M1e dernière lecture > 24 h ⇒ « à rouvrir »');
  dit(e('leboncoin', { comptes: [{ id: 'a', lu: T - 30 * H }, { id: 'b', lu: T - 1 * H }] }) === 'relie', 'M1f la lecture la PLUS RÉCENTE fait foi');
  dit(e('leboncoin', { comptes: [{ id: 'a' }] }) === 'relie', 'M1g date de lecture inconnue ⇒ relié, la fraîcheur ne se dit pas (jamais « à rouvrir » deviné)');
  dit(e('ebay', { comptes: [{ id: 'x', delie: true }] }) === 'arelier', 'M1h eBay : tous ses comptes déliés ⇒ « à relier »');
  dit(e('ebay', { comptes: [{ id: 'x', delie: true }, { id: 'y' }] }) === 'relie', 'M1i eBay : un compte encore relié ⇒ « relié »');
  dit(e('vinted', { comptes: [{ vinted_user_id: 9 }], lus: undefined }) === 'lecture', 'M1j Vinted : captures pas encore lues ⇒ « en cours »');
  dit(e('vinted', { comptes: [{ vinted_user_id: 9 }], lus: { 9: T - 40 * H } }) === 'arouvrir', 'M1k Vinted : capture de plus de 24 h ⇒ « à rouvrir »');
  dit(e('vinted', { comptes: [{ vinted_user_id: 9 }], lus: null }) === 'relie', 'M1l Vinted : dates pas sues ⇒ relié (les comptes existent)');
  const sept = Array.from({ length: 7 }, (_, i) => ({ id: 'c' + i, lu: T - H }));
  dit(R.etatSite('leboncoin', { comptes: sept, maintenant: T }).n === 7, 'M1m 7 comptes ⇒ n = 7');

  // ── M2. L'extension en trois états
  dit(R.etatExtension(null) === undefined && R.etatExtension({ ext: { present: false } }) === undefined, 'M2 extension pas encore entendue ⇒ pas su (undefined)');
  dit(R.etatExtension({ ext: { present: false, appelsFinis: true } }) === 'absente', 'M2b aucune réponse après les appels ⇒ « absente »');
  dit(R.etatExtension({ ext: { present: true, version: '5.600.0' }, attendue: '5.676.0' }) === 'retard', 'M2c ancienne version ⇒ « retard »');
  dit(R.etatExtension({ ext: { present: true }, attendue: '5.676.0' }) === 'retard', 'M2d muette sur sa version ⇒ « retard » (pas su ≠ oui)');
  dit(R.etatExtension({ ext: { present: true, version: '5.676.0' }, attendue: '5.676.0' }) === 'ok', 'M2e à jour ⇒ « ok »');

  // ── M3. UN geste par rangée
  const g = (x, o) => R.gesteSite(x, o).geste;
  dit(g({ site: 'ebay', etat: 'pasrelie' }, { ext: 'absente' }) === 'relier-ebay', 'M3 eBay pas relié ⇒ « Relier » (connexion officielle, sans extension)');
  dit(g({ site: 'ebay', etat: 'arelier' }, {}) === 'relier-ebay', 'M3b eBay délié ⇒ « Relier »');
  dit(g({ site: 'leboncoin', etat: 'pasrelie' }, { ext: 'ok' }) === 'ouvrir', 'M3c Leboncoin pas relié, extension à jour ⇒ « Ouvrir leboncoin.fr »');
  dit(g({ site: 'vestiaire', etat: 'pasrelie' }, { ext: 'absente' }) === 'extension', 'M3d extension absente ⇒ l’installer d’abord');
  dit(g({ site: 'vestiaire', etat: 'arouvrir' }, { ext: 'retard' }) === 'extension', 'M3e extension ancienne ⇒ la mettre à jour d’abord');
  dit(g({ site: 'leboncoin', etat: 'pasrelie' }, { ext: 'ok', telephone: true }) === 'extension', 'M3f au téléphone ⇒ « depuis l’ordinateur » (jamais « Ouvrir » qui ne relierait rien)');
  dit(g({ site: 'leboncoin', etat: 'pasrelie' }, {}) === 'extension', 'M3k extension pas encore entendue ⇒ jamais « Ouvrir » promis (pas su ≠ oui)');
  dit(g({ site: 'leboncoin', etat: 'lecture' }, { ext: 'ok' }) === null, 'M3g pendant la lecture ⇒ aucun geste');
  dit(g({ site: 'leboncoin', etat: 'passu' }, { ext: 'ok' }) === 'relire', 'M3h pas su ⇒ « Relire », jamais « Relier »');
  dit(g({ site: 'vinted', etat: 'relie', lu: T }, { ext: 'ok' }) === 'comptes', 'M3i relié ⇒ le détail (Mes comptes)');
  dit(R.gesteSite({ site: 'leboncoin', etat: 'arouvrir' }, { ext: 'ok' }).phrase === 'ms.p.arouvrir.leboncoin', 'M3j à rouvrir ⇒ sa phrase propre');

  // ── M3bis. UNE ligne sous le nom (17 déc. : Julien renvoie la capture sans un mot ⇒ trop de texte)
  const st = (x, o) => R.sousTitreSite(x, { maintenant: T, ...o });
  dit(st({ site: 'vinted', etat: 'relie', n: 1, lu: T - 5 * 60e3 }, { ext: 'ok' }).suite?.cle === 'ms.s.ajour', 'M3l relié, lu il y a 5 min ⇒ « 1 compte · à jour »');
  dit(st({ site: 'leboncoin', etat: 'relie', n: 7, lu: T - 2 * H }, { ext: 'ok' }).suite?.cle === 'ms.s.age', 'M3m relié, lu il y a 2 h ⇒ « 7 comptes · il y a 2 h »');
  dit(st({ site: 'vinted', etat: 'relie', n: 1, lu: null }, { ext: 'ok' }).suite == null, 'M3n date pas sue ⇒ « 1 compte », jamais « à jour » deviné');
  dit(st({ site: 'vestiaire', etat: 'arouvrir', n: 1, lu: T - 30 * H }, { ext: 'ok', telephone: true }).cle === 'ms.s.ordinateur', 'M3o au téléphone ⇒ « À ouvrir sur l’ordinateur »');
  dit(st({ site: 'ebay', etat: 'arelier', n: 1 }, { ext: 'ok', telephone: true }).cle === 'ms.s.arefaire', 'M3p eBay délié ⇒ « Connexion à refaire » (même au téléphone)');
  dit(st({ site: 'leboncoin', etat: 'passu' }, {}).cle === 'ms.s.passu', 'M3q pas su ⇒ « Lecture ratée », jamais « pas relié »');
  const msx = sansCommentaires(lire('src/mesSites/MesSites.jsx'));
  dit(!/note=/.test((msx.match(/function RangeeSite[\s\S]*?\n}\n/) || [''])[0]) && !/ms\.p\.relie'/.test(msx + src), 'M3r la rangée n’a qu’UNE ligne (aucune note) et « VRM le lit seul » n’est plus dit');

  // ── M4. L'entrée d'Aujourd'hui : discrète, jamais un reproche récurrent (§2.10)
  const E = (o) => Object.fromEntries(R.SITES_MES_SITES.map((s) => [s, { site: s, etat: o[s] || 'relie' }]));
  const base = { etats: E({ leboncoin: 'pasrelie' }), plateformes: ['vinted', 'leboncoin'] };
  dit(R.entreeAMontrer(base) === true, 'M4 un site choisi pas relié, un autre relié ⇒ l’entrée se montre');
  dit(R.entreeAMontrer({ ...base, reglage: { masque: true } }) === false, 'M4b après son « × » ⇒ plus jamais');
  dit(R.entreeAMontrer({ ...base, premiersPas: true }) === false, 'M4c jamais en même temps que la carte des premiers pas');
  dit(R.entreeAMontrer({ ...base, exemple: true }) === false, 'M4d jamais en mode exemple');
  dit(R.entreeAMontrer({ ...base, etats: E({ leboncoin: 'pasrelie', ebay: 'lecture' }) }) === false, 'M4e pendant une lecture ⇒ rien (pas de carte qui apparaît puis part)');
  dit(R.entreeAMontrer({ ...base, plateformes: ['vinted'] }) === false, 'M4f un site qu’il n’a pas choisi ne compte pas');
  dit(R.entreeAMontrer({ ...base, etats: E({ leboncoin: 'passu' }) }) === false, 'M4g « pas su » ne vaut pas « pas relié »');
  dit(R.entreeAMontrer({ ...base, plateformes: null }) === false, 'M4h sites choisis pas sus ⇒ rien');

  // ── M5. Le câblage
  const app = sansCommentaires(lire('src/App.jsx'));
  const ms = sansCommentaires(lire('src/mesSites/MesSites.jsx'));
  const pp = sansCommentaires(lire('src/premiersPas/PremiersPas.jsx'));
  const cpt = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/tab==='messites'&&[^\n]*<EcranMesSites/.test(app), 'M5 l’écran « Mes sites » est rendu (route ?tab=messites)');
  dit(/aLaDemande\w*\(\(\) => import\('\.\/mesSites\/MesSites\.jsx'\)|lazySur\(\(\) => import\('\.\/mesSites\/MesSites\.jsx'\)/.test(app) && !/^import[^\n]*mesSites\/MesSites/m.test(app), 'M5b chargé à la demande (rien dans le paquet du démarrage)');
  dit((app.match(/data-ms-menu/g) || []).length >= 2, 'M5c entrée dans le Menu (téléphone et ordinateur)');
  dit(/<CarteMesSitesApp\b/.test(cpt), 'M5d l’entrée discrète d’Aujourd’hui est montée');
  dit(/aller\('\?tab=messites'\)/.test(pp), 'M5e entrée dans les premiers pas');
  // ⚠️ (24 déc., Julien après essai : « ça, tu dégages ») plus de page intermédiaire d'un site : `espace_<site>` part sur
  // l'onglet d'entrée de son espace (prouvé ou non), « Relier » vit dans Mes sites et le « ⋯ » de l'espace ; seul un site
  // FERMÉ garde l'écran « Arrive bientôt ». M5f contrôle donc la nouvelle règle (commit 0aa92be684, audit-barre-racine R4).
  dit(/const m = \/\^espace_\(vinted\|ebay\|leboncoin\|vestiaire\)\$\/\.exec\(tab\);(?: if \(m && !estBientotIci\(m\[1\]\)\) annoncerSiteEnCours\(m\[1\]\);)? if \(m && !estBientotIci\(m\[1\]\)\) NAV_ESPACE\.aller\(m\[1\], ''\)/.test(app) && !/<SiteARelier\b/.test(app), 'M5f l’onglet d’un site (les 4) ouvre son espace sans page intermédiaire ; « Relier » reste dans Mes sites');
  dit(/\/api\/ebay/.test(ms) && /authurl/.test(ms), 'M5g eBay « Relier » ouvre la connexion officielle (comme Réglages)');
  dit(!/role="switch"/.test(ms), 'M5h aucun interrupteur écrit à la main');
  // ── M6. UN seul endroit pour relier (audit UX du 17 déc. : « Relier un compte » menait à Mes comptes, Vinted d'abord)
  const vides = { 'src/natif/TableauTravail.jsx': /data-tt-relier/, 'src/natif/ecrans/Aujourdhui.jsx': /'data-v4-vide': 'sans-compte'/, 'src/ecrans/Compta.jsx': /'data-v4-vide': 'sans-compte'/, 'src/ecrans/Comptabilite.jsx': /data-colis-relier/, 'src/ecrans/Stock.jsx': /commun\.relierCompte/ };
  const malVides = Object.entries(vides).filter(([f, re]) => { const t = sansCommentaires(lire(f)); return t.split('\n').filter((l) => re.test(l) || /relierCompte/.test(l)).some((l) => /vintedaccounts/.test(l)) || !/messites/.test(t); }).map(([f]) => f);
  dit(!malVides.length, 'M6 « Relier un compte » des écrans vides ouvre « Mes sites » (plus Mes comptes Vinted)', malVides);
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx')); const cat = sansCommentaires(lire('src/parametres/categories.js'));
  dit(/id:'messites'[^\n]*setTab\('messites'\)/.test(reg) && /items: \['messites'/.test(cat), 'M6b Réglages : « Mes sites » en tête de « Plateformes et comptes »');
  const eb = sansCommentaires(lire('src/brancher/etatBrancher.js'));
  dit(/f\.sites/.test(eb) && /'aucun-' \+ site/.test(eb), 'M6c Extension : « aucun compte » nomme SES sites (jamais « Ouvre Vinted » à qui ne vend pas sur Vinted)');
  const dm = lire('src/parcoursNouveau/Demarrage.jsx') || '';   // (un « /* » dans une adresse fausse la coupe des commentaires de ce fichier)
  dit(/data-dm-ext-besoin/.test(dm) && /SITES_AVEC_EXTENSION = \['vinted', 'leboncoin', 'vestiaire'\]/.test(dm), 'M6d parcours : l’étape Extension nomme les sites cochés qui en ont besoin');
  fin();
})().catch((e) => { dit(false, 'l’audit a pu tourner', e && e.stack || e); fin(); });
