#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LANCEMENT VINTED SEUL (22 déc. 2026, décision de Julien)
//   node scripts/audit-vinted-seul.cjs            (les contrôles)
//   node scripts/audit-vinted-seul.cjs --recopie  (recopie la règle dans l'extension, puis les contrôles)
//   node scripts/audit-vinted-seul.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// « VRM se lance avec Vinted seul. Leboncoin, Vestiaire Collective et eBay ne sont pas encore au niveau : pour les clients,
// cachés ou « bientôt », tant qu'ils ne valent pas Vinted. » Julien, propriétaire de l'installation, garde tout.
//   R  la RÈGLE (api/_lib/plateformes-ouvertes.js), exécutée : propriétaire ⇒ les quatre ; client ⇒ Vinted ; « pas su »
//      ⇒ Vinted ; l'interrupteur est une constante ; le propriétaire est prouvé par la base OU par VRM_OWNER_UID ;
//   S  le SERVEUR exécuté (decisionServeur sur une fausse base) : un client n'a aucun geste ni capture Leboncoin /
//      Vestiaire / eBay (raison « bientot ») ; le propriétaire garde tout, même base muette ; abonnement, eBay ;
//   X  l'EXTENSION : la copie de la règle est identique ; le repli serveur muet n'ouvre rien à un client ; les tâches de
//      fond des autres sites passent par la porte ; l'Accueil, le pop-up, la ligne des pages « bientôt » ; le manifeste ;
//   A  l'APP : une règle d'écran (src/plateformesOuvertesApp.js) branchée sur les sites présents, les filtres, les choix,
//      la redirection vers « Bientôt », Connexions ;
//   P  les PAGES PUBLIQUES : accueil, /tarifs, JSON-LD, llms.txt, fiches Web Store : aucune promesse Leboncoin / Vestiaire
//      / eBay disponible ; « Bientôt » dans le tableau ;
//   D  CLAUDE.md : la décision au §3, sous 60 000 octets ; la passation.
// Aucune donnée réelle (dépôt PUBLIC) : identifiants inventés, fausse base en mémoire.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── LA RECOPIE : le bloc de la règle, tel quel, dans l'extension ────────────
const BLOC = /\/\/ <plateformes-ouvertes-regle>\n([\s\S]*?)\/\/ <\/plateformes-ouvertes-regle>/;
const COPIES = ['vinted-sync-extension/background.js'];
const blocDe = (txt) => { const m = BLOC.exec(txt || ''); return m ? m[1] : null; };
if (process.argv.includes('--recopie')) {
  const source = blocDe(fs.readFileSync(path.join(RACINE_DEPOT, 'api/_lib/plateformes-ouvertes.js'), 'utf8'));
  if (source == null) { console.log('❌ --recopie : bloc <plateformes-ouvertes-regle> absent de la source'); process.exit(1); }
  for (const rel of COPIES) {
    const f = path.join(RACINE_DEPOT, rel);
    const t = fs.readFileSync(f, 'utf8');
    if (!BLOC.test(t)) { console.log(`❌ --recopie : marqueurs absents de ${rel}`); process.exit(1); }
    fs.writeFileSync(f, t.replace(BLOC, () => '// <plateformes-ouvertes-regle>\n' + source + '// </plateformes-ouvertes-regle>'));
    console.log(`↻ recopié dans ${rel}`);
  }
}

// ── --prouve : chaque mutation dans une COPIE de l'arbre doit rougir ─────────
const MUTATIONS = [
  ['une plateforme ouverte à tous', 'api/_lib/plateformes-ouvertes.js', "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin']);"],
  ['pas su = propriétaire', 'api/_lib/plateformes-ouvertes.js', "  if (user && typeof user === 'object' && user.proprietaire === true) return PLATEFORMES_TOUTES_PO.slice();", "  if (!user || user.proprietaire !== false) return PLATEFORMES_TOUTES_PO.slice();"],
  ['VRM_OWNER_UID ignoré', 'api/_lib/plateformes-ouvertes.js', '  if (u && e && u === e) return true;', ''],
  ['serveur : plus de porte « bientôt »', 'api/_lib/offres-serveur.js', "  if (plateformePO(site) && !plateformeOuverte({ proprietaire: proprio }, site)) return", "  if (false) return"],
  ['serveur : propriétaire enfermé quand la base se tait', 'api/_lib/offres-serveur.js', "  if ((!acc || typeof acc !== 'object') && proprio === true) acc = { proprietaire: true, obligatoire: false };", ''],
  ['eBay : porte retirée', 'api/ebay.js', "    if (!plateformeOuverte({ proprietaire: estProprietaireInstallation({ uid: owner, acces: accPf }) }, 'ebay')) {", '    if (false) {'],
  ['abonnement : « ouvertes » oublie le propriétaire', 'api/compte.js', '    ouvertes: plateformesOuvertes({ proprietaire: estProprietaireInstallation({ uid: u.id, acces: acc }) }),', "    ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'],"],
  ['extension : repli muet ouvre Leboncoin', 'vinted-sync-extension/background.js', "    if (pf !== 'vinted' && !plateformeOuverte({ proprietaire: base ? base.proprietaire === true : undefined }, pf)) return", "    if (false) return"],
  ['extension : copie de la règle retouchée', 'vinted-sync-extension/background.js', "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);"],
  ['extension : tâche Leboncoin sans porte', 'vinted-sync-extension/background.js', "const TACHES_SITE_FERMABLES = Object.freeze({ lbc: 'leboncoin',", "const TACHES_SITE_FERMABLES = Object.freeze({ lbcx: 'leboncoin',"],
  ['extension : Accueil montre tous les sites', 'vinted-sync-extension/background.js', '  const sitesO = sites.filter((x) => ouvertes.includes(x.site));', '  const sitesO = sites;'],
  ['app : pas su = propriétaire', 'src/plateformesOuvertesApp.js', '  return a && typeof a === \'object\' && a.proprietaire === true ? true : (preuve ? true : undefined);', "  return true;"],
  ['app : sites présents non filtrés', 'src/App.jsx', '    return filtrerOuvertes(s);', '    return s;'],
  ['app : plus de redirection « Bientôt »', 'src/App.jsx', "    if(siteFermeTab(tab, platSub)){", "    if(false){"],
  ['app : sélecteur non filtré', 'src/plateformes.js', '  for (const p of PLATEFORMES) if (voit(p.id) && ouverteIci(p.id)) out.push(', '  for (const p of PLATEFORMES) if (voit(p.id)) out.push('],
  ['tarifs : Leboncoin « Oui » dans le tableau', 'src/tarifs/Tarifs.jsx', "    ['plateformes', 'bientot', 'bientot', 'bientot'],", "    ['plateformes', 'non', 'non', 'oui'],"],
  ['accueil : promesse Leboncoin dans le titre', 'scripts/seo-pages-publiques.mjs', "const TITRE_ACCUEIL = 'VRM, l’outil des revendeurs Vinted';", "const TITRE_ACCUEIL = 'VRM, l’outil des revendeurs Vinted, Leboncoin et eBay';"],
  ['Web Store : résumé Leboncoin', 'docs/web-store/fiche-fr.md', 'Relie tes comptes Vinted à VRM : annonces', 'Relie tes comptes Vinted, Leboncoin, eBay et Vestiaire à VRM : annonces'],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  const copier = (dest) => {
    for (const d of ['api', 'scripts', 'src', 'public', path.join('docs', 'web-store'), path.join('docs', 'passation')]) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true, filter: (s) => !/node_modules|\.zip$|\/fx\//.test(s) });
    fs.mkdirSync(path.join(dest, 'vinted-sync-extension'), { recursive: true });
    for (const f of ['background.js', 'manifest.json', 'vrm-offre-site.js', 'vrm-accueil.js', 'popup.js']) fs.copyFileSync(path.join(RACINE_DEPOT, 'vinted-sync-extension', f), path.join(dest, 'vinted-sync-extension', f));
    for (const f of ['package.json', 'CLAUDE.md', 'index.html']) { try { fs.copyFileSync(path.join(RACINE_DEPOT, f), path.join(dest, f)); } catch (_) {} }
  };
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'vinted-seul-'));
    copier(t);
    const f = path.join(t, fichier);
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : le texte visé n'existe plus dans ${fichier}`); ko++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-vinted-seul.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'vert (PAS attrapée)'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${attrapees === MUTATIONS.length && ko === 0 ? '✅' : '❌'} audit-vinted-seul --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

(async () => {
  // CONTROLES
  console.log(`\n${ko ? '❌' : '✅'} audit-vinted-seul : ${ok} contrôles verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
