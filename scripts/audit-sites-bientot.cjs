#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LEBONCOIN ET VESTIAIRE « ARRIVE BIENTÔT » (23 déc. 2026, décision de Julien)
//   node scripts/audit-sites-bientot.cjs           (les contrôles)
//   node scripts/audit-sites-bientot.cjs --prouve  (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, mot pour mot : « il vaut mieux les garder fermés… On laisse le bouton, mais on met Arrive bientôt. »
// La fermeture du 22 déc. (règle, serveur, extension, écran PlateformeBientot) est jugée par audit-plateformes-bientot ;
// celui-ci juge ce que le 23 déc. ajoute :
//   E  l'ÉTIQUETTE : « Arrive bientôt » (5 langues, par tr()), sur chaque endroit qui présente Leboncoin ou Vestiaire à un
//      client : l'écran du site fermé, le choix des plateformes, Connexions, Mes sites, le choix de plateforme des offres,
//      les marques de l'accueil ;
//   B  le BOUTON reste : pour un client, Leboncoin et Vestiaire ont chacun leur entrée au Menu du téléphone ET dans la
//      colonne de l'ordinateur, sous « Arrive bientôt », qui ouvre l'écran du site (donc PlateformeBientot) — jamais caché,
//      jamais un bouton mort ; la barre fixe du bas n'en porte aucun ;
//      ⚠️ (26 déc., Julien : « tu peux enlever, genre, les sites. Le Bon Coin et Vestiaire Collectif. Sur l'ordi pour l'instant ») À
//      l'ORDINATEUR, leur bouton QUITTE la colonne (remplace le 23 déc. là seulement) ; le chemin reste : « Mes sites » du menu du
//      compte, une ligne par site RELIÉ, l'espace ouvert et le vendeur qui n'a QUE ces sites gardent leur groupe (règle exécutée) ;
//   O  les OFFRES : Leboncoin et Vestiaire ne se CHOISISSENT pas pour payer (règle exécutée) ; le checkout, l'essai et le
//      changement de plateforme REFUSENT une plateforme hors de la liste, AVANT toute session Stripe ;
//   A  les ANCIENS abonnés : la règle des offres ne les bride jamais (exécutée : un « Toutes les plateformes » d'avant la
//      grille garde Leboncoin et Vestiaire ; un Solo qui avait choisi Leboncoin le garde).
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
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

const FICHIERS = [
  'api/_lib/plateformes-ouvertes.js', 'api/_lib/plan-regle.js', 'api/_lib/offres-serveur.js', 'api/compte.js',
  'src/App.jsx', 'src/navigation/espaces.js', 'src/natif/PlateformeBientot.jsx', 'src/natif/BarreLaterale.jsx', 'src/natif/GrilleMenu.jsx', 'src/ChoixPlateformes.jsx',
  'src/mesSites/MesSites.jsx', 'src/connexions/Connexions.jsx', 'src/abonnement/PlansSoloPro.jsx', 'src/Accueil.jsx',
  ...LANGUES.flatMap((l) => [`src/i18n/langues/${l}/plateformesBientot.js`, `src/i18n/langues/${l}-accueil.js`]),
];

const MUTATIONS = [
  ['étiquette : « Bientôt » au lieu de « Arrive bientôt »', 'src/i18n/langues/fr/plateformesBientot.js', '"pf.bientot": "Arrive bientôt",', '"pf.bientot": "Bientôt",'],
  ['étiquette : retirée de l’écran du site fermé', 'src/natif/PlateformeBientot.jsx', "<span className=\"n-plateforme-bientot-mot\">{tr('pf.bientot')}</span>", ''],
  ['étiquette : retirée du choix des plateformes', 'src/ChoixPlateformes.jsx', "<small>{tr('pf.bientot')}</small>", '<small></small>'],
  ['étiquette : retirée du groupe du Menu', 'src/App.jsx', "return t.length ? [{ titre: tr('pf.bientot'), cle: 'bientot', tuiles: t }] : [];", "return t.length ? [{ titre: '', cle: 'bientot', tuiles: t }] : [];"],
  ['bouton : Vestiaire caché du Menu', 'src/navigation/espaces.js', "    if (!o.includes(s)) l.push(Object.freeze({ site: s, etat: 'bientot' }));", "    if (!o.includes(s) && s !== 'vestiaire') l.push(Object.freeze({ site: s, etat: 'bientot' }));"],
  ['bouton : groupe absent du Menu du téléphone', 'src/App.jsx', '...v4, ...groupeBientot]', '...v4]'],
  ['colonne : Leboncoin et Vestiaire y reviennent', 'src/App.jsx', '...groupes, ...bientotCol]', '...groupes, ...groupeBientot]'],
  ['chemin : Leboncoin relié sans ligne au menu du compte', 'src/App.jsx', '{sitesEspaces().filter((s) => SITES_HORS_COLONNE.includes(s)).map((s) => <LigneMenuLat', '{[].map((s) => <LigneMenuLat'],
  ['colonne : un vendeur Leboncoin seul enfermé dehors', 'src/navigation/espaces.js', '? v : l;', '? v : v;'],
  ['bouton : mort (n’ouvre rien)', 'src/App.jsx', "onChoisir: bientot ? () => { revenirSurOnglet(); setTab(cible); } :", 'onChoisir: bientot ? () => {} :'],
  ['checkout : plateforme hors liste acceptée', 'api/compte.js', "  if (unePf && !PLATEFORMES_EXTENSION.includes(plateformeSolo)) return repondre(res, 400,", "  if (false) return repondre(res, 400,"],
  ['offres : Leboncoin choisissable', 'api/_lib/plan-regle.js', "export const PLATEFORMES_EXTENSION_CHOIX = Object.freeze(['vinted', 'ebay']);", "export const PLATEFORMES_EXTENSION_CHOIX = Object.freeze(['vinted', 'ebay', 'leboncoin']);"],
  ['règle : Leboncoin ouvert à tous (choisissable)', 'api/_lib/plateformes-ouvertes.js', "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin', 'vestiaire']);"],
  ['essai : plateforme hors liste acceptée', 'api/_lib/offres-serveur.js', "  if (unePf && !PLATEFORMES_EXTENSION.includes(plateforme)) return repondre(res, 400,", "  if (false) return repondre(res, 400,"],
  ['anciens abonnés : « Toutes » d’avant la grille bridé', 'api/_lib/plan-regle.js', "  if (plan === PLAN_PRO && !(String(m.cgv_version || '') >= CGV_GRILLE_DEPUIS)) { plan = PLAN_ILLIMITE; raison = 'cgv-anterieures-grille'; }", ''],
];

if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'sites-bientot-'));
    for (const f of FICHIERS) { const d = path.join(t, f); fs.mkdirSync(path.dirname(d), { recursive: true }); try { fs.copyFileSync(path.join(RACINE_DEPOT, f), d); } catch (_) { /* absent : l'audit le dira */ } }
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
  console.log(`${attrapees === MUTATIONS.length && ko === 0 ? '✅' : '❌'} audit-sites-bientot --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href + '?t=' + Date.now());

(async () => {
  // ── E · l'étiquette ────────────────────────────────────────────────────────────────────────────────────────────
  const ATTENDU = { fr: /^Arrive bientôt$/, en: /^Coming soon$/, es: /^Llega pronto$/, it: /^In arrivo$/, de: /^Kommt bald$/ };
  for (const l of LANGUES) {
    let d = {};
    try { d = (await imp(`src/i18n/langues/${l}/plateformesBientot.js`)).default || {}; } catch (e) { dit(false, `E ${l} : le fichier de langue se charge`, e.message); continue; }
    dit(ATTENDU[l].test(String(d['pf.bientot'] || '')), `E ${l} : l’étiquette dit « Arrive bientôt » (${d['pf.bientot']})`, d['pf.bientot']);
    // Le titre de l'écran ne répète pas l'étiquette (une fois par écran).
    dit(String(d['pf.bientot.titre'] || '') === '{site}', `E ${l} : le titre de l’écran du site fermé est le nom du site (l’étiquette n’y est pas répétée)`, d['pf.bientot.titre']);
    const acc = lire(`src/i18n/langues/${l}-accueil.js`);
    const m = /"accueil\.marques\.bientot": "([^"]*)"/.exec(acc);
    dit(m && ATTENDU[l].test(m[1]), `E ${l} : les marques de l’accueil (Leboncoin, Vestiaire) disent « Arrive bientôt »`, m && m[1]);
  }
  const ENDROITS = [
    ['src/natif/PlateformeBientot.jsx', /<span className="n-plateforme-bientot-mot">\{tr\('pf\.bientot'\)\}<\/span>/, 'l’écran du site fermé'],
    ['src/ChoixPlateformes.jsx', /pf\.estBientot\(p\.id\) \?[\s\S]{0,400}?<small>\{tr\('pf\.bientot'\)\}<\/small>/, 'le choix des plateformes (inscription, Paramètres)'],
    ['src/connexions/Connexions.jsx', /if \(estBientotIci\(id\)\) return <Rangee[^\n]*sousTitre=\{tr\('pf\.bientot'\)\}/, 'Connexions'],
    // (24 déc., arrivee-client) « préviens-moi » à la place de la pastille quand on peut s'y inscrire : « Bientôt » reste dit en sous-titre.
    ['src/mesSites/MesSites.jsx', /sousTitre=\{siteAvecAttente\(k\) \? tr\('pf\.bientot'\) : ''\} fin=\{siteAvecAttente\(k\) \? <PreviensCourt site=\{k\}\/> : <Pastille>\{tr\('pf\.bientot'\)\}<\/Pastille>\}/, 'Mes sites'],
    ['src/abonnement/PlansSoloPro.jsx', /bientot \? <small> · \{tr\('pf\.bientot'\)\}<\/small> : null/, 'le choix de plateforme des offres'],
  ];
  for (const [f, re, nom] of ENDROITS) dit(re.test(sansCommentaires(lire(f))), `E ${nom} : l’étiquette « Arrive bientôt » (${f})`);

  // ── B · le bouton reste ───────────────────────────────────────────────────────────────────────────────────────
  const app = sansCommentaires(lire('src/App.jsx'));
  // ⚠️ (24 déc., Julien : « dans le Plus, tous les autres onglets, tu les mettras floutés, avec Vestiaire Collective et Leboncoin … les
  // autres, tu mets que ça arrive bientôt ») Le groupe se calcule par LA règle des autres sites (src/navigation/espaces.js `sitesAutres`,
  // exécutée ici) : tout site FERMÉ à ce compte est « bientot » ; le propriétaire (tout ouvert) n'en a aucun.
  let sites = [];
  try { const E = await imp('src/navigation/espaces.js'); sites = E.sitesAutres({ offre: null, ouverts: ['vinted'] }).filter((x) => x.etat === 'bientot').map((x) => x.site);
    dit(E.sitesAutres({ offre: null, ouverts: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] }).length === 0, 'B le propriétaire (tout ouvert) : aucun bouton « Arrive bientôt »'); } catch (e) { dit(false, 'B espaces.js se charge', e.message); }
  // (30 déc., lancement) l'interrupteur `PLATEFORMES_BIENTOT` (src/plateformesVisibles.js) cache Leboncoin et Vestiaire à TOUS :
  // caché ⇒ AUCUN bouton (une seule ligne « Bientôt » aux listes de plateformes, audit-plateformes-bientot V) ; pas caché ⇒ leur bouton.
  let cache = () => false; try { cache = (await imp('src/plateformesVisibles.js')).plateformeCachee; } catch (_) { /* avant le 30 déc. */ }
  dit(['leboncoin', 'vestiaire'].every((x) => (cache(x) ? !sites.includes(x) : sites.includes(x))), 'B Leboncoin ET Vestiaire ont leur bouton « Arrive bientôt » (ou, cachés, aucun)', sites.join(','));
  const grp = /const autresSites = sitesAutres\(([\s\S]*?)const groupeBientot = \[\.\.\.groupeOffre, \.\.\.\(\(\) => \{([\s\S]*?)\}\)\(\)\];/.exec(app);
  const g = grp ? grp[1] + grp[2] : '';
  dit(/^\{ offre: sitesDeLOffreIci\(\), ouverts: plateformesOuvertesIci\(\) \}\);/.test(grp ? grp[1] : '') && /autresSites\.filter\(\(x\) => x\.etat === 'bientot'\)/.test(g), 'B le bouton n’apparaît que pour un site FERMÉ à ce compte (le propriétaire garde ses écrans)');
  dit(/const cible = 'espace_' \+ id;/.test(g) && /onChoisir: bientot \? \(\) => \{ revenirSurOnglet\(\); (?:setTab\(cible\)|ouvrirEcranMenu\(cible, setTab\)); \}/.test(g)   /* (29 déc., revue Menu n° 13) par la demande d'écran commune */, 'B le toucher ouvre l’écran du site (PlateformeBientot), jamais un bouton mort');
  dit(/'aria-label': nom \+ ' · ' \+ tr\(bientot \? 'pf\.bientot' : 'esp\.offre\.sup'\)/.test(g), 'B chaque bouton porte « Arrive bientôt » (nom accessible, bulle de la colonne)');
  dit(/return t\.length \? \[\{ titre: tr\('pf\.bientot'\), cle: 'bientot', tuiles: t \}\] : \[\];/.test(g), 'B le groupe s’intitule « Arrive bientôt »');
  // (27 déc.) `sitesSeuls` = `groupeSites`, `plusN1` = `groupePlus(deja)` sans un site qui y est déjà (« Leboncoin » y était deux fois) : leur source est exigée.
  dit(/return \[\.\.\.groupeProprio, \.\.\.plusN1, \.\.\.sitesSeuls, \.\.\.v4, \.\.\.groupeBientot\]/.test(app) && /const plusN1 = groupePlus\(deja\)\.map/.test(app) && /const sitesSeuls = groupeSites,/.test(app), 'B le Menu du téléphone porte le groupe');
  // (26 déc.) LA COLONNE de l'ordinateur ne porte plus Leboncoin ni Vestiaire ; un AUTRE site fermé (eBay) y reste.
  dit(/const bientotCol = groupeBientot\.map\([^\n]*SITES_HORS_COLONNE\.includes/.test(app) && /return \[\.\.\.tete, \.\.\.groupeSites, \.\.\.groupes, \.\.\.bientotCol\]/.test(app), 'B la colonne de l’ordinateur ne porte plus Leboncoin ni Vestiaire (26 déc.), un autre site fermé y reste');
  try { const E = await imp('src/navigation/espaces.js');
    dit(E.SITES_HORS_COLONNE.join() === 'leboncoin,vestiaire' && E.sitesColonne(['journee', 'vinted', 'ebay', 'leboncoin', 'vestiaire']).join() === 'vinted,ebay', 'B colonne : Vinted et eBay seuls, même avec Leboncoin et Vestiaire reliés');
    dit(E.sitesColonne(['vinted', 'leboncoin'], 'leboncoin').join() === 'vinted,leboncoin' && E.sitesColonne(['leboncoin']).join() === 'leboncoin' && E.sitesColonne(['vestiaire', 'leboncoin']).length === 2, 'B colonne : l’espace OUVERT garde son groupe ; un vendeur qui n’a que ces sites les garde');
  } catch (e) { dit(false, 'B sitesColonne se charge', e.message); }
  dit(/sitesEspaces\(\)\.filter\(\(s\) => SITES_HORS_COLONNE\.includes\(s\)\)\.map\(\(s\) => <LigneMenuLat/.test(app) && /'data-ms-menu': ''/.test(app), 'B le chemin de l’ordinateur : « Mes sites » et une ligne par site relié, au menu du compte');
  // (24 déc., audit qualité train 7 I7) la rangée de logos SANS nom (le « V » nu) est remplacée par des entrées nommées, logo + nom.
  dit(/const groupes = groupesMenu\(\{[^\n]*rangee: false, entrees/.test(app) && !/rangee: g\.cle === 'sites'/.test(app), 'B à l’ordinateur, chaque site est une entrée NOMMÉE (logo + nom), jamais un logo seul');
  dit(/\{siteBientot \? <PlateformeBientot site=\{siteBientot\}\/> :/.test(app) && /const siteBientot = \(\(\) => \{ const m = \/\^espace_\(\\w\+\)\$\/\.exec\(tab\);/.test(app), 'B « espace_leboncoin » / « espace_vestiaire » fermés ⇒ l’écran « Arrive bientôt », rien du site monté');
  dit(!/groupeBientot[^\n]*tabsDeBarre|BARRE[^\n]*leboncoin/.test(app), 'B la barre fixe du bas n’en porte aucun');

  // ── O · les offres ─────────────────────────────────────────────────────────────────────────────────────────────
  try {
    const PR = await imp('api/_lib/plan-regle.js');
    for (const p of ['leboncoin', 'vestiaire']) {
      dit(!PR.PLATEFORMES_EXTENSION.includes(p), `O ${p} ne se choisit pas pour payer (9,99 / 19,99)`, JSON.stringify(PR.PLATEFORMES_EXTENSION));
      dit(!PR.PLATEFORMES_EXTENSION_CHOIX.includes(p), `O ${p} n’est pas parmi les plateformes à choisir, même ouvert un jour (on n’encaisse jamais pour un site « bientôt »)`);
      dit(PR.plateformeExtension(p) !== p, `O une demande « ${p} » n’est jamais rangée comme plateforme payée`);
    }
  } catch (e) { dit(false, 'O plan-regle se charge', e.message); }
  const cpt = sansCommentaires(lire('api/compte.js'));
  // (24 déc., offres par site) la porte du site au paiement est `siteAuPaiement` (plan-regle.js : une version OUVERTE seulement,
  // jamais devinée entre deux) — rejouée par scripts/audit-offres-par-site.cjs.
  const iRefus = cpt.indexOf("  if (unePf && !site.ok) return repondre(res, 400, { erreur: 'plateforme'");
  const iStripe = cpt.indexOf("stripeApi('POST', 'checkout/sessions'");
  dit(iRefus > 0 && iStripe > iRefus, 'O checkout : une plateforme hors liste (Leboncoin, Vestiaire) est refusée (400) AVANT toute session Stripe', `${iRefus} / ${iStripe}`);
  dit(/const site = siteAuPaiement\(veutExt \? PLAN_EXTENSION : PLAN_PRO, unePf \? \(corps\.plateforme \|\| \(depuisExtension \? 'vinted' : ''\)\) : ''\);/.test(cpt) && /const plateformeSolo = unePf && site\.ok \? site\.plateforme : '';/.test(cpt), 'O checkout : la plateforme vient de SON choix, jamais devinée (sauf le panneau de l’extension, qui ne vend que Vinted)');
  dit(/if \(unePf && !PLATEFORMES_EXTENSION\.includes\(plateforme\)\) return repondre\(res, 409, \{ erreur: 'extension'/.test(cpt), 'O changer de plateforme vers Leboncoin / Vestiaire : refusé');
  const osv = sansCommentaires(lire('api/_lib/offres-serveur.js'));
  dit(/const site = siteAuPaiement\(plan, unePf/.test(osv) && /if \(unePf && !site\.ok\) return repondre\(res, 400, \{ ok: false, raison: 'plateforme'/.test(osv), 'O essai gratuit sur Leboncoin / Vestiaire : refusé');

  // ── A · les anciens abonnés ───────────────────────────────────────────────────────────────────────────────────
  try {
    const PR = await imp('api/_lib/plan-regle.js');
    const sub = (meta) => ({ items: { data: [{ id: 'si_1', quantity: 1, price: { id: 'price_essai', lookup_key: PR.CLE_PRIX_PRO, recurring: { interval: 'month' } } }] }, metadata: meta });
    const ancien = PR.planDeLAbonnement(sub({ cgv_version: '2026-12-20' }));
    const r1 = PR.regleVentes({ plan: ancien.plan });
    dit(ancien.plan === PR.PLAN_ILLIMITE && PR.plateformeDansOffre(r1, 'leboncoin') && PR.plateformeDansOffre(r1, 'vestiaire'),
      'A un « Toutes les plateformes » souscrit avant la grille garde Leboncoin et Vestiaire (jamais bridé)', JSON.stringify(ancien));
    const r2 = PR.regleVentes({ plan: PR.PLAN_SOLO, plateformeSolo: 'leboncoin' });
    dit(PR.plateformeDansOffre(r2, 'leboncoin'), 'A un Solo qui avait choisi Leboncoin le garde (jamais bridé)', JSON.stringify(r2));
  } catch (e) { dit(false, 'A la règle des anciens abonnés s’exécute', e.message); }

  console.log(`\n${ko ? '❌' : '✅'} audit-sites-bientot : ${ok} contrôles verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
