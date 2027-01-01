#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LEBONCOIN, VESTIAIRE ET eBAY « BIENTÔT » POUR LES CLIENTS (22 déc. 2026, décision de Julien)
//   node scripts/audit-plateformes-bientot.cjs           (les contrôles)
//   node scripts/audit-plateformes-bientot.cjs --prouve  (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
//   node scripts/audit-plateformes-bientot.cjs --recopie (recopie le bloc <plateformes-bientot-regle> dans l'extension)
// ═══════════════════════════════════════════════════════════════════════════
// « Sur les pages publiques (accueil, /tarifs, inscription, choix des plateformes) et dans l'app pour les clients,
// Leboncoin et Vestiaire Collective s'affichent “Bientôt” : vrai logo, mention “Bientôt”, pas de geste. eBay reste fermé
// tant qu'il n'est pas validé, et s'affiche aussi “Bientôt”. Julien, le propriétaire, garde l'accès aux 4. »
//   R  la RÈGLE (api/_lib/plateformes-ouvertes.js), exécutée : client ⇒ Vinted ; « pas su » ⇒ Vinted ; propriétaire ⇒ 4 ;
//   S  le SERVEUR : decisionServeur EXÉCUTÉ (un client n'a aucun geste Leboncoin / Vestiaire / eBay : « bientot »), quelle que
//      soit son offre (Tout VRM compris) ; eBay : ni relier ni publier ;
//   A  l'APP : une seule règle d'écran (src/plateformesOuvertesApp.js, qui IMPORTE la règle), branchée sur les sites
//      présents, l'écran d'un site fermé (« Bientôt », rien du site monté), Mes sites, Connexions, le choix des
//      plateformes — chaque fois la marque, « Bientôt », AUCUN geste ;
//   V  (30 déc., lancement — Julien : « tu enlèves tout ce qui parle de Leboncoin et Vestiaire Collective […] rien de visuellement
//      présent […] hormis le fait que ça arrive ») L'INTERRUPTEUR VISUEL `PLATEFORMES_BIENTOT` (src/plateformesVisibles.js), exécuté :
//      caché pour TOUS (propriétaire compris), une seule ligne « Bientôt » là où une liste de plateformes est montrée, « Quoi de neuf »
//      et le Menu sans eux, la copie de l'extension identique (`--recopie` la refait), aucun module de calcul ne lit l'interrupteur
//      (les totaux ne bougent pas) ; le rendu : scripts/bancs/plateformes-bientot.cjs ;
//   P  les PROMESSES PUBLIQUES (accueil dans les 5 langues, /tarifs, index.html, confiance, la visite de bienvenue) :
//      aucune phrase ne présente Leboncoin, Vestiaire ou eBay comme déjà disponible.
// Aucune donnée réelle (dépôt PUBLIC), aucune requête réseau.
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
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Les fichiers lus (copiés tels quels pour --prouve).
const FICHIERS = [
  'api/_lib/plateformes-ouvertes.js', 'api/_lib/offres-serveur.js', 'api/compte.js', 'api/ebay.js',
  'src/plateformesOuvertesApp.js', 'src/App.jsx', 'src/natif/PlateformeBientot.jsx', 'src/ChoixPlateformes.jsx',
  'src/mesSites/MesSites.jsx', 'src/connexions/Connexions.jsx', 'src/Accueil.jsx', 'api/_lib/plan-offres.js',
  'src/Bienvenue.jsx', 'index.html', 'public/confiance.html',
  // (30 déc.) l'interrupteur visuel et ce qu'il cache
  'src/plateformesVisibles.js', 'src/natif/BientotLigne.jsx', 'src/navigation/espaces.js', 'src/nouveautes.js', 'src/nouveautesRegles.js', 'src/nouveautesLangues.js', 'src/dateParis.js',
  'src/nouveautesPubliques.js', 'src/connexions/toutesConnexions.js', 'src/parcoursNouveau/Demarrage.jsx', 'src/PublierPartout.jsx', 'src/publier/PublierDeuxSites.jsx',
  'src/ecrans/Reglages.jsx', 'src/natif/PlateformeBientot.jsx', 'src/ecrans/Stats.jsx', 'src/ecrans/FilsTous.jsx', 'vinted-sync-extension/background.js', 'vinted-sync-extension/vrm-ui.js', 'vinted-sync-extension/vrm-visite.js',
  'vinted-sync-extension/vrm-accueil.js', 'vinted-sync-extension/popup.js', 'src/i18n/index.js',
  ...['fr', 'en', 'es', 'it', 'de'].flatMap((l) => [`src/i18n/langues/${l}-accueil.js`, `src/i18n/langues/${l}/tarifs.js`, `src/i18n/langues/${l}/plateformesBientot.js`]),
];

const MUTATIONS = [
  ['règle : Leboncoin ouvert à tous', 'api/_lib/plateformes-ouvertes.js', "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay', 'leboncoin']);"],
  ['règle : pas su = propriétaire', 'api/_lib/plateformes-ouvertes.js', "  if (user && typeof user === 'object' && user.proprietaire === true) return PLATEFORMES_TOUTES_PO.slice();", "  if (!user || user.proprietaire !== false) return PLATEFORMES_TOUTES_PO.slice();"],
  ['serveur : plus de porte « bientôt » aux gestes', 'api/_lib/offres-serveur.js', "  if (plateformeOuverte({ proprietaire: estProprietaireInstallation({ uid: owner, acces: acc }) }, site)) return null;", "  return null;"],
  ['serveur : la route saute la porte', 'api/_lib/offres-serveur.js', "  if (porte) { const { status: st, ...corpsP } = porte; return repondre(res, st, corpsP); }", ""],
  ['eBay : relier ouvert à un client', 'api/ebay.js', "export const EBAY_FERME_CLIENT = new Set(['authurl', ", "export const EBAY_FERME_CLIENT = new Set(['authurlx', "],
  ['app : sites présents non filtrés', 'src/App.jsx', "    const o=filtrerOuvertes(s, proprioPf);", "    const o=s;"],
  ['app : écran d’un site fermé monté', 'src/App.jsx', "        {siteBientot ? <PlateformeBientot site={siteBientot}/> :", "        {false ? <PlateformeBientot site={siteBientot}/> :"],
  ['app : pas su = propriétaire', 'src/App.jsx', "proprietaireMemorise((authState.user && authState.user.id) || '') === true ? true : undefined)", "true)"],
  ['app : Mes sites sans « Bientôt »', 'src/mesSites/MesSites.jsx', "  const bientot = SITES_MES_SITES.filter((x) => pf.estBientot(x) && !plateformeCachee(x));", "  const bientot = [];"],
  ['app : Connexions propose de relier', 'src/connexions/Connexions.jsx', "  if (estBientotIci(id)) return", "  if (false) return"],
  ['app : choix des plateformes cliquable', 'src/ChoixPlateformes.jsx', ".map(p => pf.estBientot(p.id) ?", ".map(p => false ?"],
  ['accueil : promesse Leboncoin', 'src/i18n/langues/fr-accueil.js', '"accueil.offres.inclus4": "Vinted (Leboncoin, eBay et Vestiaire : bientôt)",', '"accueil.offres.inclus4": "Vinted, Leboncoin, eBay et Vestiaire",'],
  ['offres : Tout VRM promet les plateformes', 'src/i18n/langues/fr-accueil.js', '"offres.inclus.toutesPlateformes": "Vinted ; Leboncoin, Vestiaire et eBay bientôt",', '"offres.inclus.toutesPlateformes": "Vinted, Leboncoin, Vestiaire et eBay",'],
  ['accueil (anglais) : eBay disponible', 'src/i18n/langues/en-accueil.js', '"accueil.faq.ebay.r1": "Not yet: eBay is coming soon to VRM.",', '"accueil.faq.ebay.r1": "Yes. eBay links through its own sign-in page.",'],
  // (30 déc.) la clé « tarifs.cmp.sites.valeur » n'existe plus : la phrase de tête de /tarifs à la place
  ['tarifs : plateformes toutes disponibles', 'src/i18n/langues/fr/tarifs.js', '{i} tout VRM sur 2 plateformes (eBay bientôt).",', '{i} tout VRM sur Vinted, Leboncoin et Vestiaire.",'],
  ['index.html : titre multi-plateformes', 'index.html', '<title>VRM — tes ventes Vinted, colis et compta au même endroit</title>', '<title>VRM — tes ventes Vinted, Leboncoin, eBay et Vestiaire au même endroit</title>'],
  ['visuel : interrupteur vide', 'src/plateformesVisibles.js', "const PLATEFORMES_BIENTOT = Object.freeze(['leboncoin', 'vestiaire']);", "const PLATEFORMES_BIENTOT = Object.freeze([]);"],
  ['visuel : le propriétaire revoit tout', 'src/plateformesOuvertesApp.js', ".filter((p) => !plateformeCachee(p));", ";"],
  ['visuel : tuile « Arrive bientôt » au Menu', 'src/navigation/espaces.js', "    if (plateformeCachee(s)) continue;", ""],
  ['visuel : Mes sites sans filtre', 'src/mesSites/MesSites.jsx', "pf.estBientot(x) && !plateformeCachee(x));", "pf.estBientot(x));"],
  ['visuel : Mes sites sans ligne « Bientôt »', 'src/mesSites/MesSites.jsx', "      <BientotLigne/>\n", ""],
  ['visuel : Connexions nomme Leboncoin', 'src/connexions/Connexions.jsx', " && !plateformeCachee(id));   // (30 déc., lancement)", ");   // (30 déc., lancement)"],
  ['visuel : choix des plateformes sans filtre', 'src/ChoixPlateformes.jsx', "PLATEFORMES.filter(p => !plateformeCachee(p.id)).map(", "PLATEFORMES.map("],
  ['visuel : Quoi de neuf sans filtre', 'src/nouveautesRegles.js', "  return visibleALancement(liste).filter(", "  return liste.filter("],
  ['visuel : Quoi de neuf public sans filtre', 'src/nouveautesPubliques.js', "  if (nommeCachee(titre) || nommeCachee(phrase)) return null;", ""],
  ['visuel : Publier partout garde un site caché', 'src/plateformesOuvertesApp.js', "export const parmiProposes = (sites, garde) => parmiProposesRegle(sites, garde).filter((s) => !plateformeCachee(s));", "export const parmiProposes = parmiProposesRegle;"],
  ['visuel : démarrage sans ligne « Bientôt »', 'src/parcoursNouveau/Demarrage.jsx', "      <BientotLigne/>\n", ""],
  ['visuel : réglages Leboncoin dans Paramètres', 'src/ecrans/Reglages.jsx', "SITES_REGLAGES.filter((site) => !plateformeCachee(site)).map(", "SITES_REGLAGES.map("],
  ['visuel : Statistiques nomment Leboncoin', 'src/ecrans/Stats.jsx', "{regrouperCachees(plateformes, tr('stats.autresSites')).map(", "{plateformes.map("],
  ['visuel : l’avis « pas pu lire » de Messages nomme Leboncoin', 'src/ecrans/FilsTous.jsx', "nomsAffiches(pasLus, tr('pf.autreSite'), (p) => p)", "pasLus"],
  ['visuel : la fonte perd un euro', 'src/plateformesVisibles.js', "  return [...vues, ligne ? ligne(lues[0], total, auMoins) : { [cle]: nom, [montant]: total, auMoins, groupe: true }];", "  return vues;"],
  ['visuel : ligne « Bientôt » cliquable', 'src/natif/BientotLigne.jsx', " aria-disabled=\"true\"", ""],
  ['extension : copie dérivée', 'vinted-sync-extension/vrm-ui.js', "const PLATEFORMES_BIENTOT = Object.freeze(['leboncoin', 'vestiaire']);", "const PLATEFORMES_BIENTOT = Object.freeze(['leboncoin']);"],
  ['extension : ligne Leboncoin dans l’Accueil', 'vinted-sync-extension/background.js', "  for (let i = sites.length - 1; i >= 0; i--) if (plateformeCachee(sites[i].site)) sites.splice(i, 1);", ""],
  ['extension : scripts Leboncoin enregistrés', 'vinted-sync-extension/background.js', "acc[b.site] === true && eteinte[b.site] === false).map(enregistrementDe)", "acc[b.site] === true).map(enregistrementDe)"],
  ['extension : le propriétaire perd sa capture', 'vinted-sync-extension/background.js', "  return p === true ? false : p === false ? true : null;\n}", "  return true;\n}"],
  ['extension : le client garde la capture', 'vinted-sync-extension/background.js', "  return p === true ? false : p === false ? true : null;\n}", "  return false;\n}"],
  ['extension : messages des pages cachées traités', 'vinted-sync-extension/background.js', "(sp && plateformeCachee(sp) ? eteinteIci(sp) : Promise.resolve(false))", "Promise.resolve(false)"],
  ['accueil : « Bientôt » retiré des marques', 'src/Accueil.jsx', "<span className=\"av-marques-bientot-mot\">{tr('accueil.marques.bientot')}</span>", ''],
];

// ── (30 déc.) LA COPIE DE L'INTERRUPTEUR DANS L'EXTENSION ──
const RE_BLOC = /\/\/ <plateformes-bientot-regle>\n[\s\S]*?\/\/ <\/plateformes-bientot-regle>\n/;
const COPIES = ['vinted-sync-extension/background.js', 'vinted-sync-extension/vrm-ui.js'];
if (process.argv.includes('--recopie')) {
  const m = RE_BLOC.exec(fs.readFileSync(path.join(RACINE_DEPOT, 'src/plateformesVisibles.js'), 'utf8'));
  if (!m) { console.log('❌ bloc <plateformes-bientot-regle> introuvable dans src/plateformesVisibles.js'); process.exit(1); }
  for (const f of COPIES) { const p = path.join(RACINE_DEPOT, f); const t = fs.readFileSync(p, 'utf8'); if (!RE_BLOC.test(t)) { console.log('❌ pas de bloc dans ' + f); process.exit(1); } fs.writeFileSync(p, t.replace(RE_BLOC, () => m[0])); console.log('✅ recopié dans ' + f); }
  process.exit(0);
}

if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-bientot-'));
    for (const f of FICHIERS) { const d = path.join(t, f); fs.mkdirSync(path.dirname(d), { recursive: true }); try { fs.copyFileSync(path.join(RACINE_DEPOT, f), d); } catch (_) { /* absent : l'audit le dira */ } }
    try { fs.symlinkSync(path.join(RACINE_DEPOT, 'node_modules'), path.join(t, 'node_modules')); } catch (_) { /* rien */ }
    const f = path.join(t, fichier);
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : le texte visé n'existe plus dans ${fichier}`); ko++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'vert (PAS attrapée)'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${attrapees === MUTATIONS.length && ko === 0 ? '✅' : '❌'} audit-plateformes-bientot --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);
// Les clés d'un fichier de langue (« "clé": "texte", » une par ligne).
const cles = (rel) => { const o = {}; const re = /^\s*"([\w.]+)":\s*"((?:[^"\\]|\\.)*)"/gm; let m; const t = lire(rel); while ((m = re.exec(t))) o[m[1]] = JSON.parse('"' + m[2] + '"'); return o; };
const AUTRES = /leboncoin|vestiaire|ebay/i;
const BIENTOT = { fr: /bientôt|pas encore|à leur ouverture|ouverte/i, en: /coming soon|not yet|as it opens|as soon as it opens|open platform/i, es: /pronto|próximamente|todavía no|en cuanto abran|abierta/i, it: /presto|in arrivo|non ancora|appena aprono|aperta/i, de: /bald|demnächst|noch nicht|sobald sie öffnen|offenen/i };
// Les phrases qui NOMMENT une plateforme sans rien promettre : marques des propriétaires, la question de la FAQ.
const EBAY_VERSION = new Set(['offres.inclus.appEbay', 'offres.cmp.app.extension']);
const NOMME_SANS_PROMETTRE = new Set(['accueil.pied.affiliation', 'accueil.faq.ebay.q', 'accueil.faq.vestiaire.q', 'offres.nomCourt.illimite']);   // (23 déc.) le nom court de la tuile, rendu SEULEMENT avec « Bientôt » dessous (contrôle O ci-dessous)

(async () => {
  // ── R. la règle ─────────────────────────────────────────────────────────────
  console.log('\n── R. la règle (api/_lib/plateformes-ouvertes.js)');
  let R = null;
  try { R = await imp('api/_lib/plateformes-ouvertes.js'); } catch (e) { dit(false, 'R la règle se charge', e.message); }
  if (R) {
    dit(JSON.stringify(R.plateformesOuvertes({ proprietaire: false })) === '["vinted","ebay"]', 'R un client : Vinted et eBay (ouverture du 24 déc.)', JSON.stringify(R.plateformesOuvertes({ proprietaire: false })));
    dit(JSON.stringify(R.plateformesOuvertes(undefined)) === '["vinted","ebay"]' && JSON.stringify(R.plateformesOuvertes({})) === '["vinted","ebay"]', 'R « pas su » : Vinted et eBay (jamais Leboncoin ni Vestiaire)');
    dit(R.plateformesOuvertes({ proprietaire: true }).length === 4, 'R le propriétaire garde les quatre');
    dit(['leboncoin', 'vestiaire'].every((p) => R.plateformesBientot({ proprietaire: false }).includes(p)) && !R.plateformesBientot({ proprietaire: false }).includes('ebay'), 'R Leboncoin et Vestiaire « Bientôt » pour un client ; eBay ouvert');
    dit(R.estProprietaireInstallation({ uid: 'a', acces: undefined, env: '' }) === undefined, 'R base muette, aucune variable : « pas su »');
  }

  // ── S. le serveur ───────────────────────────────────────────────────────────
  console.log('\n── S. le serveur');
  try {
    const O = await imp('api/_lib/offres-serveur.js');
    const owner = '11111111-2222-4333-8444-555555555555';
    dit(O.porteBientot(owner, { proprietaire: false, obligatoire: true }, 'ebay') === null && O.porteBientot(owner, undefined, 'ebay') === null, 'S eBay ouvert à un client et au « pas su » (ouverture du 24 déc.)');
    for (const site of ['leboncoin', 'vestiaire']) {
      const d = O.porteBientot(owner, { proprietaire: false, obligatoire: true }, site);
      dit(d && d.ok === false && d.raison === 'bientot' && d.status === 403, `S porteBientot EXÉCUTÉE : un client n'a aucun geste ${site} (« bientot »)`, JSON.stringify(d));
      const pasSu = O.porteBientot(owner, undefined, site);
      dit(pasSu && pasSu.raison === 'bientot', `S accès pas lu : ${site} reste fermé`, JSON.stringify(pasSu));
      dit(O.porteBientot(owner, { proprietaire: true }, site) === null, `S le propriétaire garde ${site}`);
    }
    dit(O.porteBientot(owner, { proprietaire: false }, 'vinted') === null, 'S Vinted reste ouvert à tous');
  } catch (e) { dit(false, 'S porteBientot exécutable sans réseau', e.message); }
  const osrc = sansCommentaires(lire('api/_lib/offres-serveur.js'));
  dit(/const porte = porteBientot\(u\.id, acc, site\);\s*\n\s*if \(porte\) \{ const \{ status: st, \.\.\.corpsP \} = porte; return repondre\(res, st, corpsP\); \}\s*\n\s*const d = await decisionServeur\(/.test(osrc), 'S la route des gestes passe la porte « Bientôt » AVANT la règle des offres');
  const cp = sansCommentaires(lire('api/compte.js'));
  dit(/ouvertes: plateformesOuvertes\(\{ proprietaire: estProprietaireInstallation\(\{ uid: u\.id, acces: acc \}\) \}\)/.test(cp), 'S l’abonnement rend `ouvertes` (la même règle)');
  const eb = sansCommentaires(lire('api/ebay.js'));
  const m = /export const EBAY_FERME_CLIENT = new Set\(\[([^\]]*)\]\)/.exec(eb);
  const fermes = m ? m[1].split(',').map((x) => x.trim().replace(/'/g, '')) : [];
  dit(['authurl', 'publish', 'programmer'].every((a) => fermes.includes(a)), 'S eBay : relier, publier, programmer fermés à un client', fermes.join(','));
  const iPorte = eb.indexOf("if (EBAY_FERME_CLIENT.has(action) && !plateformeOuverte({ proprietaire: estProprietaireInstallation({ uid: owner, acces: await accesDeRequete(req) }) }, 'ebay'))");
  const iAuth = eb.indexOf("if (action === 'authurl')");
  dit(iPorte > 0 && iAuth > iPorte, 'S eBay : la porte passe AVANT toute action fermée');

  // ── A. l'app ────────────────────────────────────────────────────────────────
  console.log('\n── A. l’app');
  const pa = sansCommentaires(lire('src/plateformesOuvertesApp.js'));
  dit(/from '\.\.\/api\/_lib\/plateformes-ouvertes\.js'/.test(pa) && !/\['vinted'/.test(pa), 'A une seule règle : l’app IMPORTE celle du serveur, sans liste à elle');
  dit(/proprietaire: proprio === true \? true : undefined/.test(pa), 'A l’écran : seul `true` ouvre (pas su ⇒ client)');
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/const o=filtrerOuvertes\(s, proprioPf\);/.test(app), 'A les sites présents (filtres, colonne) sans plateforme fermée');
  dit(/return filtrerOuvertes\(r\.filter/.test(app), 'A « Plus » : pas de rangée pour une plateforme fermée');
  // (24 déc., essentiel-extension) entre les deux, la porte de l'app à 9,99 € (un écran fermé n'est pas monté non plus).
  dit(/\{siteBientot \? <PlateformeBientot site=\{siteBientot\}\/> :\s*(?:porteEcranApp\(porteeCoque, tab\)==='ferme' \? <GardeEcran nom="offre-app-ferme">[^\n]*\n)?\s*<EcransGardes/.test(app), 'A l’écran d’un site fermé : « Bientôt », rien du site monté');
  dit(/const proprioPf = !MULTI_USER \|\| proprioLuPf === true \? true : proprioLuPf === false \? false : \(proprietaireMemorise\(\(authState\.user && authState\.user\.id\) \|\| ''\) === true \? true : undefined\);/.test(app), 'A « propriétaire » à l’écran : lu, sinon la dernière réponse lue ici ; rien ⇒ client');
  const pb = sansCommentaires(lire('src/natif/PlateformeBientot.jsx'));
  dit(/<MarqueSite/.test(pb) && /tr\('pf\.bientot'\)/.test(pb) && !/onClick|<button|<Bouton|href=/.test(pb), 'A l’écran « Bientôt » : la marque, le mot, aucun geste');
  const ms = sansCommentaires(lire('src/mesSites/MesSites.jsx'));
  dit(/const bientot = SITES_MES_SITES\.filter\(\(x\) => pf\.estBientot\(x\)(?: && !plateformeCachee\(x\))?\);/.test(ms) && /const ouverts = SITES_MES_SITES\.filter\(\(x\) => !pf\.estBientot\(x\)\);/.test(ms), 'A Mes sites : les fermées à part, « Bientôt »');
  const rb = /bientot\.map\(\(k\) => <Rangee[\s\S]*?\/>\)/.exec(ms);
  dit(rb && /tr\('pf\.bientot'\)/.test(rb[0]) && !/onClick|fin="chevron"/.test(rb[0]), 'A Mes sites : la rangée « Bientôt » n’a aucun geste');
  dit(/plateformes0 \? plateformes0\.filter\(\(x\) => !pf\.estBientot\(x\)\)/.test(ms), 'A la carte « relie tes sites » ne propose jamais une plateforme fermée');
  const cx = sansCommentaires(lire('src/connexions/Connexions.jsx'));
  const rc = /if \(estBientotIci\(id\)\) return <Rangee[^\n]*\/>;/.exec(cx);
  dit(rc && /tr\('pf\.bientot'\)/.test(rc[0]) && !/onClick/.test(rc[0]), 'A Connexions : une plateforme fermée dit « Bientôt », sans geste');
  const ch = sansCommentaires(lire('src/ChoixPlateformes.jsx'));
  dit(/PLATEFORMES(?:\.filter\(p => !plateformeCachee\(p\.id\)\))?\.map\(p => pf\.estBientot\(p\.id\) \? <div[^>]*data-plateforme-bientot=""/.test(ch) && /<MarqueSite site=\{p\.id\}[^>]*\/><span><b>\{p\.nom\}<\/b><small>\{tr\('pf\.bientot'\)\}<\/small>/.test(ch), 'A le choix des plateformes : marque, « Bientôt », pas un bouton');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const k = cles(`src/i18n/langues/${l}/plateformesBientot.js`);
    dit(['pf.bientot', 'pf.bientot.titre', 'pf.bientot.phrase', 'pf.bientot.groupe'].every((x) => k[x]), `A les textes « Bientôt » en ${l}`);
  }


  // ── V. l'interrupteur visuel (30 déc., lancement) ─────────────────────────────
  console.log('\n── V. Leboncoin et Vestiaire cachés à l’écran (src/plateformesVisibles.js)');
  const MOT = /leboncoin|le bon coin|vestiaire|\blbc\b/i;
  let PV = null;
  try { PV = await imp('src/plateformesVisibles.js'); } catch (e) { dit(false, 'V l’interrupteur se charge (src/plateformesVisibles.js)', e.message); }
  if (PV) {
    dit(JSON.stringify(PV.PLATEFORMES_BIENTOT) === '["leboncoin","vestiaire"]', 'V l’interrupteur : Leboncoin et Vestiaire', JSON.stringify(PV.PLATEFORMES_BIENTOT));
    dit(['leboncoin', 'lbc', 'plat_leboncoin', 'espace_vestiaire', 'vc', 'Vestiaire'].every((x) => PV.plateformeCachee(x)) && !['vinted', 'ebay', 'kops', 'plat_ebay', ''].some((x) => PV.plateformeCachee(x)), 'V toute écriture du site (lbc, vc, plat_…, espace_…) ; Vinted, eBay, Kops jamais cachés');
    {
      const L = [{ nom: 'Vinted', ca: 100 }, { nom: 'Leboncoin', ca: 20.1 }, { nom: 'eBay', ca: null }, { nom: 'Vestiaire Collective', ca: 30.2, auMoins: true }];
      const g = PV.regrouperCachees(L, 'Autres sites');
      const somme = (l) => Math.round(l.reduce((t, x) => t + (x.ca == null ? 0 : x.ca * 100), 0));
      dit(somme(g) === somme(L) && g.length === 3 && !g.some((x) => MOT.test(x.nom)) && g[2].nom === 'Autres sites' && g[2].auMoins === true && g[1].ca === null,
        'V Statistiques : Leboncoin et Vestiaire fondus en « Autres sites », le total au centime près, « au moins » gardé', JSON.stringify(g));
      dit(PV.regrouperCachees([{ nom: 'Vinted', ca: 5 }, { nom: 'Leboncoin', ca: null }, { nom: 'Vestiaire Collective', ca: null }], 'Autres sites').length === 1, 'V Statistiques : rien de lu chez eux ⇒ aucune ligne « Autres sites »');
    }
    dit(PV.nomsBientot().join(', ') === 'Leboncoin, Vestiaire Collective', 'V la ligne « Bientôt » nomme les deux, de l’interrupteur', PV.nomsBientot().join(', '));
    // La copie de l'extension : le MÊME bloc, mot pour mot.
    const bloc = (t) => { const m = RE_BLOC.exec(t); return m ? m[0] : ''; };
    const ref = bloc(lire('src/plateformesVisibles.js'));
    for (const f of COPIES) dit(ref && bloc(lire(f)) === ref, `V la copie de l’extension est identique (${f}) — sinon : --recopie`);
  }
  try {
    const PA = await imp('src/plateformesOuvertesApp.js');
    for (const pr of [true, false, undefined]) dit(!PA.ouvertesPour(pr).some((x) => PV && PV.plateformeCachee(x)) && PA.ouvertesPour(pr).includes('vinted'), `V à l’écran, aucune plateforme cachée n’est ouverte (propriétaire = ${pr})`, PA.ouvertesPour(pr).join(','));
    dit(PA.parmiProposes(['vinted', 'leboncoin', 'vestiaire', 'ebay'], () => true).join(',') === 'vinted,ebay', 'V Publier partout et les choix : un site caché n’est jamais montré, même « déjà là »', PA.parmiProposes(['vinted', 'leboncoin', 'vestiaire', 'ebay'], () => true).join(','));
    dit(['leboncoin', 'vestiaire'].every((x) => PA.PLATEFORMES_BIENTOT_PUBLIC.includes(x)), 'V les pages publiques les disent « Bientôt » seulement');
  } catch (e) { dit(false, 'V src/plateformesOuvertesApp.js se charge', e.message); }
  try {
    const ES = await imp('src/navigation/espaces.js');
    const autres = ES.sitesAutres({ offre: ['vinted'], ouverts: ['vinted'] }).map((x) => x.site);
    dit(!autres.some((x) => PV && PV.plateformeCachee(x)) && autres.includes('ebay'), 'V le Menu : aucune tuile « Arrive bientôt » pour un site caché (eBay hors offre reste)', autres.join(','));
  } catch (e) { dit(false, 'V src/navigation/espaces.js se charge', e.message); }
  try {
    const TC = await imp('src/connexions/toutesConnexions.js');
    const etats = Object.fromEntries(TC.CONNEXIONS.map((id) => [id, { etat: 'pasrelie' }]));
    const b = TC.bilanConnexions(etats);
    dit(b.sur === TC.CONNEXIONS.filter((id) => !(PV && PV.plateformeCachee(id))).length, 'V Connexions : « N sur M » ne compte pas les sites cachés', JSON.stringify(b));
  } catch (e) { dit(false, 'V src/connexions/toutesConnexions.js se charge', e.message); }
  // « Quoi de neuf » : aucune ligne montrée (dans aucune langue, à aucun profil) ne nomme un site caché ; la liste brute en a (le filtre sert).
  try {
    const NV = await imp('src/nouveautes.js');
    const brut = NV.NOUVEAUTES.filter((n) => MOT.test(n.titre + ' ' + n.phrase));
    const fautes = [];
    for (const langue of ['fr', 'en', 'es', 'it', 'de']) for (const vend of ['sneakers', 'autre']) for (const pour of [true, false]) {
      const l = NV.nouveautesDuCompte({ inscritLe: '2026-01-01T00:00:00Z', langue, vend, plateformes: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], plan: 'pro', pro: pour, mode: 'complet', proprietaire: pour });
      for (const n of l) if (MOT.test(`${n.titre} ${n.phrase} ${n.titreArt || ''} ${n.phraseArt || ''}`)) fautes.push(`${langue}:${n.id}`);
    }
    dit(brut.length > 5 && fautes.length === 0, `V « Quoi de neuf » : aucune des ${brut.length} lignes qui nomment Leboncoin ou Vestiaire n’est montrée`, fautes.slice(0, 8).join(', '));
    const PUB = await imp('src/nouveautesPubliques.js');
    const pubF = NV.NOUVEAUTES.map((n) => PUB.lignePublique(n)).filter((x) => x && MOT.test(x.titre + ' ' + x.phrase)).map((x) => x.id);
    dit(pubF.length === 0, 'V « Quoi de neuf » public : aucune ligne qui les nomme', pubF.slice(0, 6).join(', '));
  } catch (e) { dit(false, 'V « Quoi de neuf » se charge', e.message); }
  // La ligne « Bientôt » : grisée, sans geste, une phrase, posée aux listes de plateformes (et seulement là).
  const bl = sansCommentaires(lire('src/natif/BientotLigne.jsx'));
  dit(/data-pf-bientot-ligne=""/.test(bl) && /aria-disabled="true"/.test(bl) && /pointerEvents: 'none'/.test(bl) && !/onClick|<button|href=/.test(bl) && /tr\('pf\.bientot\.ligne'/.test(bl), 'V la ligne « Bientôt » : grisée, aucun geste, un seul texte');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const k = cles(`src/i18n/langues/${l}/plateformesBientot.js`); dit(/\{sites\}/.test(k['pf.bientot.ligne'] || '') && BIENTOT[l].test(k['pf.bientot.ligne'] || '') || (l === 'it' && /In arrivo/.test(k['pf.bientot.ligne'] || '')), `V la ligne « Bientôt » en ${l}`, k['pf.bientot.ligne']); }
  const POSEES = ['src/mesSites/MesSites.jsx', 'src/connexions/Connexions.jsx', 'src/ChoixPlateformes.jsx', 'src/parcoursNouveau/Demarrage.jsx', 'src/PublierPartout.jsx', 'src/publier/PublierDeuxSites.jsx', 'src/natif/FiltrePlateformes.jsx'];   // (31 déc.) + la feuille « Plateformes » du téléphone
  for (const f of POSEES) dit((sansCommentaires(lire(f)).match(/<BientotLigne\b/g) || []).length === 1, `V une ligne « Bientôt » (et une seule) dans ${f}`);
  const posees = [];
  for (const f of execFileSync('git', ['-C', RACINE, 'ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter((x) => /\.jsx?$/.test(x))) { if (/<BientotLigne\b/.test(lire(f))) posees.push(f); }
  dit(posees.length && posees.every((f) => POSEES.includes(f)), 'V la ligne « Bientôt » n’est posée nulle part ailleurs', posees.filter((f) => !POSEES.includes(f)).join(', '));
  dit(/if \(plateformeCachee\(site\)\) return null;/.test(sansCommentaires(lire('src/natif/PlateformeBientot.jsx'))) && /if \(siteBientot && plateformeCachee\(siteBientot\)\) \{ subVoulue\.current = null; setTab\('journee'\); \}/.test(app), 'V un ancien lien vers leur écran ramène à Ma journée (aucun écran « Bientôt » nommé)');
  dit(/const connus = \([\s\S]{0,200}\)\.filter\(\(id\) => !plateformeCachee\(id\)\);/.test(app), 'V le Menu : le groupe « Sites » sans site caché');
  const rgl = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/liste === undefined \|\| plateformeCachee\(plateforme\) \? null/.test(rgl) && /SITES_REGLAGES\.filter\(\(site\) => !plateformeCachee\(site\)\)\.map/.test(rgl) && /sitesNiveau1\(sitesReglages\)\.filter\(\(site\) => !plateformeCachee\(site\)\)/.test(rgl), 'V Paramètres : ni comptes, ni « Réglages Leboncoin / Vestiaire »');
  // (1er janv. 2027) Messages : l'avis « pas pu lire » passe par `nomsAffiches`, EXÉCUTÉ sur la vraie ligne de l'écran.
  {
    const src = lire('src/ecrans/FilsTous.jsx'), m = /const nomsPasLus = ([^\n]+);\n/.exec(src);
    const rend = (pasLus) => { try { return new Function('pasLus', 'nomsAffiches', 'tr', 'NOM_SITE', 'return ' + m[1])(pasLus, PV && PV.nomsAffiches, () => 'autre site', { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' }); } catch (e) { return 'ERREUR ' + e.message; } };
    const r = [rend(['leboncoin', 'vestiaire', 'ebay']), rend(['ebay', 'leboncoin']), rend(['vinted'])];
    dit(JSON.stringify(r) === '["Autre site, eBay","eBay, autre site","Vinted"]' && /messages\.puLireRien', \{ x: nomsPasLus \}/.test(src), 'V Messages : « pas pu lire » ne nomme aucun site caché, et le dit quand même', JSON.stringify(r));
  }
  // Les TOTAUX : aucun module de calcul ne lit l'interrupteur (cacher est VISUEL, aucun euro ne sort d'un total).
  const lecteurs = execFileSync('git', ['-C', RACINE, 'ls-files', 'src', 'api'], { encoding: 'utf8' }).split('\n').filter((x) => /\.(jsx?|mjs)$/.test(x) && /plateformesVisibles/.test(lire(x)));
  const CALCUL = /(^|\/)(argent|compta|urssaf|benefice|ventes?(Faites|Declarables|Regle)|bilan|totaux?|dac7|stats?|declar|recettes|chiffres)[^/]*\.(m?js|jsx)$|^api\//i;
  // Statistiques : le seul écran de chiffres qui l'importe, pour FONDRE les lignes cachées à l'affichage (`regrouperCachees`), rien d'autre.
  const affichageSeul = (f) => /^src\/ecrans\/Stats\.jsx$/.test(f) && /import \{ regrouperCachees \} from '\.\.\/plateformesVisibles\.js';/.test(lire(f)) && !/plateformeCachee|filtrerVisibles/.test(sansCommentaires(lire(f)));
  dit(lecteurs.length >= 8 && !lecteurs.some((f) => CALCUL.test(f) && !/plateformesVisibles\.js$/.test(f) && !affichageSeul(f)), 'V les totaux : aucun module de calcul (argent, compta, URSSAF, bénéfice, ventes, bilan, stats, serveur) ne lit l’interrupteur', lecteurs.filter((f) => CALCUL.test(f)).join(', '));
  // L'extension : rien ne tourne en silence sur leurs pages, rien n'est nommé dans le panneau.
  const bg = lire('vinted-sync-extension/background.js').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');   // (les adresses « https://*.site/* » trompent sansCommentaires : on retire les lignes de commentaire seulement)
  dit(/acc\[b\.site\] === true && eteinte\[b\.site\] === false\)\.map\(enregistrementDe\)/.test(bg) && /eteinte\[b\.site\] === null\)\) return false;/.test(bg), 'V extension : aucun script enregistré sur leurs pages hors propriétaire (et ceux d’avant retirés ; pas su ⇒ rien touché)');
  dit(/\(sp && plateformeCachee\(sp\) \? eteinteIci\(sp\) : Promise\.resolve\(false\)\)/.test(bg) && /if \(\(await eteinteIci\(site, \{ reseau: false \}\)\) !== false\) return \{ saute: 'bientot', site \};/.test(bg) && /if \(site && \(await eteinteIci\(site\)\) !== false\) return \{ accepte: false/.test(bg), 'V extension : leurs pages, leurs tâches de fond et leurs commandes ne font rien');
  dit(/if \(plateformeCachee\(sites\[i\]\.site\)\) sites\.splice\(i, 1\);/.test(bg) && /plateformeCachee\('leboncoin'\) \? \[\] : rl/.test(bg), 'V extension : l’Accueil du panneau n’a ni leur ligne ni « ce qui reste » chez eux');
  dit(/if \(\(await Promise\.all\(Object\.keys\(SITES_FACULTATIFS\)\.map\(eteinteIci\)\)\)\.every\(\(x\) => x !== false\)\) return \{ saute: 'bientot' \};/.test(bg), 'V extension : la carte « Autoriser Leboncoin et Vestiaire » ne s’ouvre plus après une mise à jour');
  dit(/\.filter\(visibleIci\)/.test(lire('vinted-sync-extension/vrm-visite.js')) && /reste_aucun_site_vinted/.test(lire('vinted-sync-extension/vrm-accueil.js')) && /VRM_UI\.plateformeCachee\(s\)/.test(lire('vinted-sync-extension/popup.js')), 'V extension : la visite, l’Accueil et la fenêtre de l’icône sans eux');
  // (30 déc., coordinateur : « cacher est VISUEL ») EXÉCUTÉ sur le vrai background.js : chez le PROPRIÉTAIRE, la capture
  // Leboncoin / Vestiaire tourne comme avant (ses 9 scripts de page, ses commandes) ; chez un CLIENT, rien ne tourne.
  try {
    const { faireFond } = require('./_fond-vm.cjs');
    const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
    const cas = async (proprio) => {
      const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension/background.js'), connecte: '111', scriptsDynamiques: true, permis: true,
        store: { vrm_proprio_ext: { owner: 'owner-banc', v: proprio, at: Date.now() } } });
      await attendre(40);
      await f.ctx.sitesAccorder('banc');
      const cmd = await f.ctx.executerCommande({ cmd: 'lbcRelire' }).catch((e) => ({ erreur: String(e && e.message || e) }));
      const tache = await f.ctx.tacheDeSite('lbc', async () => ({ fait: true }))();
      return { scripts: Object.keys(f.j.scriptsDyn || {}).length, cmd: cmd && cmd.code, tache: tache && (tache.saute || (tache.fait ? 'fait' : '')) };
    };
    const P = await cas(true), C = await cas(false);
    dit(P.scripts === 9 && P.cmd !== 'bientot' && P.tache === 'fait', 'V EXÉCUTÉ propriétaire : ses 9 scripts Leboncoin / Vestiaire, ses commandes et ses tâches de fond tournent comme avant', JSON.stringify(P));
    dit(C.scripts === 0 && C.cmd === 'bientot' && C.tache === 'bientot', 'V EXÉCUTÉ client : aucun script, commande refusée (« bientot »), tâche de fond sautée', JSON.stringify(C));
  } catch (e) { dit(false, 'V le fond de l’extension s’exécute (propriétaire / client)', e.message); }
  try {
    const vm = require('vm'); const ctx = {}; vm.createContext(ctx);
    vm.runInContext(RE_BLOC.exec(lire('vinted-sync-extension/background.js'))[0] + '\nthis.r = [plateformeCachee("leboncoin"), plateformeCachee("vc"), plateformeCachee("vinted")];', ctx);
    dit(JSON.stringify(ctx.r) === '[true,true,false]', 'V la copie de l’extension, EXÉCUTÉE : Leboncoin et Vestiaire cachés, Vinted non', JSON.stringify(ctx.r));
  } catch (e) { dit(false, 'V la copie de l’extension s’exécute', e.message); }

  // ── P. les promesses publiques ──────────────────────────────────────────────
  console.log('\n── P. aucune promesse publique de Leboncoin, Vestiaire ou eBay disponible');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const k = { ...cles(`src/i18n/langues/${l}-accueil.js`), ...cles(`src/i18n/langues/${l}/tarifs.js`) };
    // (24 déc., offres-par-site + ebay-ouvert) Les phrases de la VERSION eBAY d'une offre ne s'affichent que là où eBay est ouvert
    // (la version n'existe pas autrement) et les formes `@ebayOuvert` aussi : eBay y est nommé sans « bientôt », Leboncoin et
    // Vestiaire jamais.
    const fermesSeuls = (c) => /@ebayOuvert$/.test(c) || EBAY_VERSION.has(c);
    const fautes = Object.entries(k).filter(([c, t]) => (fermesSeuls(c) ? /leboncoin|vestiaire/i : AUTRES).test(t) && !NOMME_SANS_PROMETTRE.has(c) && !BIENTOT[l].test(t)).map(([c]) => c);
    dit(Object.keys(k).length > 50 && fautes.length === 0, `P accueil et /tarifs (${l}) : chaque phrase qui nomme Leboncoin, Vestiaire ou eBay dit « bientôt »`, fautes.join(', '));
    dit(k['accueil.marques.bientot'] && BIENTOT[l].test(k['accueil.marques.bientot']), `P le mot « Bientôt » des marques (${l})`);
  }
  const acc = sansCommentaires(lire('src/Accueil.jsx'));
  const bloc = /<div className="av-marques" data-marques="">([\s\S]*?)<\/div>/.exec(acc);
  const horsBientot = bloc ? bloc[1].replace(/<span className="av-marques-bientot"[\s\S]*<\/span>\s*$/, '') : '';
  dit(bloc && /av-marques-bientot-mot">\{tr\('accueil\.marques\.bientot'\)\}/.test(bloc[1]) && !AUTRES.test(horsBientot.replace(/PLATEFORMES_BIENTOT_PUBLIC[^}]*\}/g, '')), 'P « Marche avec » : Vinted ; Leboncoin, eBay et Vestiaire derrière « Bientôt »');
  dit(/PLATEFORMES_BIENTOT_PUBLIC\.includes\('leboncoin'\)/.test(acc), 'P les marques « Bientôt » viennent de la règle (la vue d’un client)');
  try {
    const PO = await imp('api/_lib/plan-offres.js');
    const ph = String(PO.OFFRES && PO.OFFRES.pro && PO.OFFRES.pro.phrase || '');
    dit(ph && (!AUTRES.test(ph) || BIENTOT.fr.test(ph)), 'P la phrase de Tout VRM (serveur, accueil, CGV en substance) : Leboncoin, Vestiaire, eBay « bientôt »', ph);
  } catch (e) { dit(false, 'P plan-offres se charge', e.message); }
  // (23 déc., train 6 — « personne ne paie quelque chose de fermé ») Les offres dérivées de la MÊME liste « Bientôt ».
  try {
    const PR = await imp('api/_lib/plan-regle.js');
    const POv = await imp('api/_lib/plateformes-ouvertes.js');
    const ouvertsTous = POv.PLATEFORMES_POUR_TOUS;
    const ebayFerme = !ouvertsTous.includes('ebay');
    dit(Array.isArray(PR.PLATEFORMES_EXTENSION) && PR.PLATEFORMES_EXTENSION.every((p) => ouvertsTous.includes(p)) && PR.PLATEFORMES_EXTENSION.includes('vinted'),
      'O 9,99 / 19,99 : les plateformes à choisir ⊂ les plateformes ouvertes aux clients (eBay choisissable fermé ⇒ rouge)', JSON.stringify(PR.PLATEFORMES_EXTENSION));
    dit(typeof PR.illimiteOuvertAuxClients === 'function' && PR.illimiteOuvertAuxClients() === PR.ILLIMITE_PLATEFORMES.every((p) => ouvertsTous.includes(p)) && (!ebayFerme || PR.illimiteOuvertAuxClients() === false),
      'O 24,99 payable seulement si Vinted ET eBay sont ouverts aux clients (illimite payable avec eBay fermé ⇒ rouge)');
    const prS = sansCommentaires(lire('api/_lib/plan-regle.js'));
    dit(/export const PLATEFORMES_EXTENSION = Object\.freeze\(PLATEFORMES_EXTENSION_CHOIX\.filter\(\(p\) => PLATEFORMES_POUR_TOUS\.includes\(p\)\)\);/.test(prS) && /import \{ PLATEFORMES_POUR_TOUS \} from '\.\/plateformes-ouvertes\.js';/.test(prS),
      'O une seule liste : les plateformes à choisir se DÉRIVENT de « Bientôt » (plateformes-ouvertes)');
    const cpt = sansCommentaires(lire('api/compte.js'));
    dit(/if \(veutIll && !illimiteOuvertAuxClients\(\)\) return repondre\(res, 409, \{ erreur: 'bientot'/.test(cpt), 'O checkout 24,99 : « bientot », aucune session Stripe, tant qu’eBay est fermé');
    dit(/\} else if \(cible === PLAN_ILLIMITE\) \{\n\s*if \(!illimiteOuvertAuxClients\(\)\) return repondre\(res, 409, \{ erreur: 'bientot'/.test(cpt), 'O changer d’offre vers 24,99 : « bientot » tant qu’eBay est fermé');
    dit(/illimite: \{ bientot: !illimiteOuvertAuxClients\(\) && !acc\.proprietaire, ouvert: !!ill\.ouvert && \(acc\.proprietaire \|\| illimiteOuvertAuxClients\(\)\)/.test(cpt), 'O l’état des offres : 24,99 « bientot » et pas ouvert pour un client');
    const osv = sansCommentaires(lire('api/_lib/offres-serveur.js'));
    dit(/if \(plan === PLAN_ILLIMITE && !illimiteOuvertAuxClients\(\)\) return repondre\(res, 409, \{ ok: false, raison: 'bientot'/.test(osv), 'O pas d’essai 24,99 tant qu’eBay est fermé');
    const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
    // (29 déc., revue abonnement) Le pied de la carte 24,99 ne porte plus un bouton mort « Bientôt » (le badge du haut le dit, contrôlé
    // ci-dessous) : la même règle — AUCUN bouton Payer tant qu'eBay est fermé — et la carte ne se choisit pas.
    dit(/if \(cle === 'illimite' && !e\.proprietaire && !illimiteOuvertAuxClients\(\)\) return null;/.test(rg) && /onChoix=\{\(c\) => \{ if \(!bientotIci\(c\)\) setOffreChoisie\(c\); \}\}/.test(rg), 'O la carte 24,99 : « Bientôt », aucun bouton Payer, pas choisie');
    // (26 déc., les cartes neuves de Julien : src/abonnement/CartesOffres.jsx remplacent les tuiles) « Bientôt » sur la carte elle-même, et chaque écran
    // qui vend passe SA règle `bientot` (sinon 24,99 paraîtrait ouvert tant qu’eBay est fermé).
    const co = sansCommentaires(lire('src/abonnement/CartesOffres.jsx'));
    dit(/const estBientot = \(c\) => \(typeof bientot === 'function' \? !!bientot\(c\) : false\);/.test(co) && /data-bientot=\{bt \? '' : undefined\}/.test(co) && /: bt \? <span className="co-mention" data-oc-bientot="">\{tr\('co\.bientot'\)\}<\/span>/.test(co), 'O la carte 24,99 dit « Bientôt »');
    const vend = ['src/abonnement/ChoixForfait.jsx', 'src/ecrans/Reglages.jsx', 'src/abonnement/OffresV3.jsx'].map((f) => [f, sansCommentaires(lire(f))]).filter(([, t]) => /<CartesOffres\b/.test(t));
    dit(vend.length >= 2 && vend.every(([, t]) => (t.match(/<CartesOffres\b/g) || []).length === (t.match(/<CartesOffres\b[^>]*?\bbientot=/gs) || []).length), 'O chaque écran qui vend dit à la carte si 24,99 est « Bientôt »', vend.map(([f]) => f));
    dit(/onEbay=\{estBientotIci\('ebay'\) \? null :/.test(sansCommentaires(lire('src/ecrans/Feuilles.jsx'))), 'O « Bien démarrer » : eBay pas proposé tant qu’il est « Bientôt »');
    const ps = sansCommentaires(lire('src/abonnement/PlansSoloPro.jsx'));
    dit(/const bientot = !PLATEFORMES_EXTENSION\.includes\(p\) && !coche;/.test(ps) && /disabled=\{desactive \|\| bientot \|\|/.test(ps), 'O le choix de plateforme : eBay « bientôt », ne se choisit pas');
  } catch (e) { dit(false, 'O les règles d’offre se chargent', e.message); }
  const idx = lire('index.html');
  const meta = [...idx.matchAll(/<title>([^<]*)<\/title>|content="([^"]*)"|"description":"([^"]*)"/g)].map((x) => x[1] || x[2] || x[3] || '');
  // (24 déc., OUVERTURE d'eBay) eBay est disponible : seuls Leboncoin et Vestiaire doivent rester « bientôt ».
  const metaFautes = meta.filter((t) => /leboncoin|vestiaire/i.test(t) && !BIENTOT.fr.test(t) && !/puis Leboncoin et Vestiaire/.test(t));   // « puis » = à venir
  dit(meta.length > 3 && metaFautes.length === 0, 'P index.html (titre, description, Open Graph, JSON-LD) : rien de disponible ailleurs que Vinted et eBay', metaFautes.join(' | '));
  const conf = lire('public/confiance.html');
  const lu = /data-affirmation="lu-comptes">([\s\S]*?)<\/li>/.exec(conf);
  dit(lu && BIENTOT.fr.test(lu[1]), 'P confiance : « les comptes que tu relies » dit Leboncoin, eBay, Vestiaire « bientôt »');
  const bv = lire('src/Bienvenue.jsx');
  const pl = /\{ cle: 'plateformes',[^\n]*\n[^\n]*\n[^\n]*\n/.exec(bv);
  dit(pl && BIENTOT.fr.test(pl[0]) && !/'à retirer'/.test(pl[0]), 'P la visite de bienvenue : Leboncoin, eBay « bientôt »');

  console.log(`\n${ko ? '❌' : '✅'} audit-plateformes-bientot : ${ok} contrôles verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
