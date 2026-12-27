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
  // (24 déc., OUVERTURE d'eBay — décision de Julien) Vinted ET eBay pour tous ; Leboncoin et Vestiaire restent « Bientôt ».
  ['Leboncoin ouvert à tous', 'api/_lib/plateformes-ouvertes.js', "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay', 'leboncoin']);"],
  ['eBay refermé', 'api/_lib/plateformes-ouvertes.js', "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted']);"],
  ['eBay : la connexion passe hors porte', 'api/ebay.js', "const EBAY_HORS_OFFRE = new Set(['status', ", "const EBAY_HORS_OFFRE = new Set(['status', 'authurl', "],
  ['pas su = propriétaire', 'api/_lib/plateformes-ouvertes.js', "  if (user && typeof user === 'object' && user.proprietaire === true) return PLATEFORMES_TOUTES_PO.slice();", "  if (!user || user.proprietaire !== false) return PLATEFORMES_TOUTES_PO.slice();"],
  ['VRM_OWNER_UID ignoré', 'api/_lib/plateformes-ouvertes.js', '  if (u && e && u === e) return true;', ''],
  ['serveur : plus de porte « bientôt »', 'api/_lib/offres-serveur.js', "  if (plateformePO(site) && !plateformeOuverte({ proprietaire: proprio }, site)) return", "  if (false) return"],
  ['eBay : porte retirée', 'api/ebay.js', "    if (!plateformeOuverte({ proprietaire: proprioPf }, 'ebay')) {", '    if (false) {'],
  ['eBay : propriétaire refusé', 'api/ebay.js', "    const proprioPf = estProprietaireInstallation({ uid: owner, acces: accPf }) === true;", "    const proprioPf = false;"],
  ['eBay : propriétaire enfermé quand la base se tait', 'api/ebay.js', "    if ((!accPf || typeof accPf !== 'object') && estProprietaireInstallation({ uid: owner }) === true) accPf = { proprietaire: true, obligatoire: false };", ''],
  ['eBay : propriétaire refusé par l’offre', 'api/ebay.js', 'proprietaire: proprioPf || accPf.proprietaire === true', 'proprietaire: accPf.proprietaire'],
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
  // CONTROLES — (22 déc. soir, train eBay) le fichier était resté vide (« 0 contrôles verts ») : un audit qui ne peut pas
  // échouer est pire qu'absent (§6). Le train eBay porte la RÈGLE et le SERVEUR ; la copie de l'extension, l'écran
  // (src/plateformesOuvertesApp.js) et les pages publiques viendront avec leur train : leurs contrôles s'ajoutent alors.
  const R = await imp('api/_lib/plateformes-ouvertes.js');
  // ── R : la règle, exécutée ──
  dit(JSON.stringify(R.plateformesOuvertes({ proprietaire: true })) === JSON.stringify(['vinted', 'leboncoin', 'vestiaire', 'ebay']), 'R1 le propriétaire voit les quatre plateformes');
  for (const [nom, u] of [['client', { proprietaire: false }], ['pas su (undefined)', undefined], ['pas su (null)', null], ['proprietaire « true » en texte', { proprietaire: 'true' }], ['objet vide', {}]]) {
    dit(JSON.stringify(R.plateformesOuvertes(u)) === JSON.stringify(['vinted', 'ebay']), `R2 ${nom} ⇒ Vinted et eBay (ouverture du 24 déc.)`, JSON.stringify(R.plateformesOuvertes(u)));
  }
  dit(R.plateformeOuverte({ proprietaire: false }, 'ebay') === true && R.plateformeOuverte(undefined, 'EBAY') === true && R.plateformeOuverte({ proprietaire: false }, 'leboncoin') === false && R.plateformeOuverte(undefined, 'vestiaire') === false && R.plateformeOuverte({ proprietaire: true }, 'leboncoin') === true, 'R3 eBay OUVERT au client et au « pas su » ; Leboncoin et Vestiaire fermés au client, ouverts au propriétaire');
  dit(R.plateformeOuverte({ proprietaire: false }, 'kops') === true && R.plateformeOuverte({ proprietaire: false }, 'lbc') === false && R.plateformeOuverte({ proprietaire: false }, 'inconnu') === false, 'R4 Kops = Vinted ; « lbc » = Leboncoin fermé ; site inconnu jamais ouvert');
  dit(JSON.stringify(R.PLATEFORMES_POUR_TOUS) === JSON.stringify(['vinted', 'ebay']), 'R5 l’interrupteur : Vinted et eBay pour tous', JSON.stringify(R.PLATEFORMES_POUR_TOUS));
  const U = '11111111-2222-3333-4444-555555555555';
  dit(R.estProprietaireInstallation({ uid: U, acces: undefined, env: U }) === true, 'R6 VRM_OWNER_UID prouve le propriétaire quand la base se tait');
  dit(R.estProprietaireInstallation({ uid: U, acces: undefined, env: '' }) === undefined && R.estProprietaireInstallation({ uid: U, acces: { proprietaire: false }, env: '' }) === false, 'R7 base muette sans variable ⇒ pas su ; accès lu « non » ⇒ non');
  // ── S : le serveur, exécuté puis lu ──
  const prec = process.env.VRM_OWNER_UID; delete process.env.VRM_OWNER_UID;
  let dec = null;
  try { const O = await imp('api/_lib/offres-serveur.js'); dec = await O.decisionServeur(U, { proprietaire: false, obligatoire: true }, 'geste', 'leboncoin'); } catch (e) { dec = { erreur: String(e && e.message) }; }
  if (prec !== undefined) process.env.VRM_OWNER_UID = prec;
  dit(dec && dec.ok === false && dec.status === 403 && dec.raison === 'bientot', 'S1 decisionServeur : un client n’a aucun geste Leboncoin (403 « bientot »), avant toute lecture', JSON.stringify(dec));
  const eb = sansCommentaires(lire('api/ebay.js'));
  const iHors = eb.search(/if \(!EBAY_HORS_OFFRE\.has\(action\)(?: && !eteintGerer\(action, b\))?\) \{/);   // (27 déc.) + éteindre SES règles, toujours permis (audit-serveur-critique S1)
  const iPorte = eb.indexOf("if (!plateformeOuverte({ proprietaire: proprioPf }, 'ebay')) { res.status(403).json({ ok: false, reason: 'bientot'");
  const iOffre = eb.indexOf("if (!plateformeDansOffre(pPf.plan, 'ebay'))");
  dit(iHors > 0 && iPorte > iHors && (iOffre < 0 || iPorte < iOffre), 'S2 route eBay : la porte « bientot » est posée sur toute action hors ventes déjà faites, avant l’offre');
  const hors = (/const EBAY_HORS_OFFRE = new Set\(\[([^\]]*)\]\)/.exec(eb) || [])[1] || '';
  const ouvertsSansPorte = ['authurl', 'apptoken', 'connect', 'connecter', 'oauth', 'publier', 'publish', 'programmer', 'reviser', 'prix', 'offre', 'autoregler', 'etiqacheter'].filter((a) => new RegExp(`'${a}'`).test(hors));
  dit(hors.length > 0 && ouvertsSansPorte.length === 0, 'S3 se connecter, publier, réviser, régler, acheter une étiquette ne sont PAS hors de la porte', ouvertsSansPorte.join(','));
  // ── P : le PROPRIÉTAIRE passe (Julien publie et vend dès la mise en ligne), connexion comprise ──
  const iRepli = eb.indexOf("if ((!accPf || typeof accPf !== 'object') && estProprietaireInstallation({ uid: owner }) === true) accPf = { proprietaire: true, obligatoire: false };");
  const iProprio = eb.indexOf("const proprioPf = estProprietaireInstallation({ uid: owner, acces: accPf }) === true;");
  dit(iRepli > iHors && iProprio > iRepli && iPorte > iProprio, 'P1 route eBay : base muette + VRM_OWNER_UID ⇒ accès du propriétaire, puis la porte lit le propriétaire PROUVÉ');
  dit(/planServeur\(owner, \{ proprietaire: proprioPf \|\| accPf\.proprietaire === true/.test(eb), 'P2 le propriétaire prouvé a le plan du propriétaire (jamais refusé par l’offre après la porte)');
  // La porte de la route, EXÉCUTÉE telle qu'écrite : propriétaire par la variable ⇒ ouvert ; autre compte ⇒ fermé.
  const ligneP = (/const proprioPf = ([^;]+);/.exec(eb) || [])[1] || 'false';
  const porte = (owner, accPf, env, site = 'ebay') => { const estProprietaireInstallation = (o) => R.estProprietaireInstallation({ ...o, env }); const proprioPf = eval(ligneP); return R.plateformeOuverte({ proprietaire: proprioPf }, site); };   // eslint-disable-line no-eval
  const AUTRE = '99999999-8888-7777-6666-555555555555';
  dit(porte(U, undefined, U) === true && porte(U, { proprietaire: false }, U) === true && porte(U, { proprietaire: true }, '') === true, 'P3 propriétaire (variable, ou base) ⇒ eBay autorisé, même si la base dit « non »');
  dit(porte(AUTRE, { proprietaire: false }, U) === true && porte(AUTRE, undefined, U) === true && porte(AUTRE, { proprietaire: false }, U, 'leboncoin') === false && porte(AUTRE, undefined, '', 'vestiaire') === false, 'P4 autre compte ⇒ eBay OUVERT (ouverture du 24 déc.) ; Leboncoin et Vestiaire fermés (403 « bientot »)');
  const iAuth = eb.indexOf("if (action === 'authurl') {");
  dit(iAuth > iPorte && iPorte > 0, 'S5 l’adresse de connexion eBay (authurl) n’est donnée qu’APRÈS la porte « bientot »');
  dit(/import \{[^}]*plateformeOuverte[^}]*\} from '\.\/_lib\/plateformes-ouvertes\.js'/.test(eb), 'S4 la route eBay importe la règle unique (aucune copie)');
  console.log(`\n${ko ? '❌' : '✅'} audit-vinted-seul : ${ok} contrôles verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
