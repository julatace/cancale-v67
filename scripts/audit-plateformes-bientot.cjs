#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LEBONCOIN, VESTIAIRE ET eBAY « BIENTÔT » POUR LES CLIENTS (22 déc. 2026, décision de Julien)
//   node scripts/audit-plateformes-bientot.cjs           (les contrôles)
//   node scripts/audit-plateformes-bientot.cjs --prouve  (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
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
  ['app : Mes sites sans « Bientôt »', 'src/mesSites/MesSites.jsx', "  const bientot = SITES_MES_SITES.filter((x) => pf.estBientot(x));", "  const bientot = [];"],
  ['app : Connexions propose de relier', 'src/connexions/Connexions.jsx', "  if (estBientotIci(id)) return", "  if (false) return"],
  ['app : choix des plateformes cliquable', 'src/ChoixPlateformes.jsx', "PLATEFORMES.map(p => pf.estBientot(p.id) ?", "PLATEFORMES.map(p => false ?"],
  ['accueil : promesse Leboncoin', 'src/i18n/langues/fr-accueil.js', '"accueil.offres.inclus4": "Vinted (Leboncoin, eBay et Vestiaire : bientôt)",', '"accueil.offres.inclus4": "Vinted, Leboncoin, eBay et Vestiaire",'],
  ['offres : Tout VRM promet les plateformes', 'src/i18n/langues/fr-accueil.js', '"offres.inclus.toutesPlateformes": "Vinted ; Leboncoin, Vestiaire et eBay bientôt",', '"offres.inclus.toutesPlateformes": "Vinted, Leboncoin, Vestiaire et eBay",'],
  ['accueil (anglais) : eBay disponible', 'src/i18n/langues/en-accueil.js', '"accueil.faq.ebay.r1": "Not yet: eBay is coming soon to VRM.",', '"accueil.faq.ebay.r1": "Yes. eBay links through its own sign-in page.",'],
  ['tarifs : plateformes toutes disponibles', 'src/i18n/langues/fr/tarifs.js', '"tarifs.cmp.sites.valeur": "Vinted · Leboncoin, eBay, Vestiaire : bientôt",', '"tarifs.cmp.sites.valeur": "Vinted, Leboncoin, eBay, Vestiaire",'],
  ['index.html : titre multi-plateformes', 'index.html', '<title>VRM — tes ventes Vinted, colis et compta au même endroit</title>', '<title>VRM — tes ventes Vinted, Leboncoin, eBay et Vestiaire au même endroit</title>'],
  ['accueil : « Bientôt » retiré des marques', 'src/Accueil.jsx', "<span className=\"av-marques-bientot-mot\">{tr('accueil.marques.bientot')}</span>", ''],
];

if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-bientot-'));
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
  dit(/const bientot = SITES_MES_SITES\.filter\(\(x\) => pf\.estBientot\(x\)\);/.test(ms) && /const ouverts = SITES_MES_SITES\.filter\(\(x\) => !pf\.estBientot\(x\)\);/.test(ms), 'A Mes sites : les fermées à part, « Bientôt »');
  const rb = /bientot\.map\(\(k\) => <Rangee[\s\S]*?\/>\)/.exec(ms);
  dit(rb && /tr\('pf\.bientot'\)/.test(rb[0]) && !/onClick|fin="chevron"/.test(rb[0]), 'A Mes sites : la rangée « Bientôt » n’a aucun geste');
  dit(/plateformes0 \? plateformes0\.filter\(\(x\) => !pf\.estBientot\(x\)\)/.test(ms), 'A la carte « relie tes sites » ne propose jamais une plateforme fermée');
  const cx = sansCommentaires(lire('src/connexions/Connexions.jsx'));
  const rc = /if \(estBientotIci\(id\)\) return <Rangee[^\n]*\/>;/.exec(cx);
  dit(rc && /tr\('pf\.bientot'\)/.test(rc[0]) && !/onClick/.test(rc[0]), 'A Connexions : une plateforme fermée dit « Bientôt », sans geste');
  const ch = sansCommentaires(lire('src/ChoixPlateformes.jsx'));
  dit(/PLATEFORMES\.map\(p => pf\.estBientot\(p\.id\) \? <div[^>]*data-plateforme-bientot=""/.test(ch) && /<MarqueSite site=\{p\.id\}[^>]*\/><span><b>\{p\.nom\}<\/b><small>\{tr\('pf\.bientot'\)\}<\/small>/.test(ch), 'A le choix des plateformes : marque, « Bientôt », pas un bouton');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const k = cles(`src/i18n/langues/${l}/plateformesBientot.js`);
    dit(['pf.bientot', 'pf.bientot.titre', 'pf.bientot.phrase', 'pf.bientot.groupe'].every((x) => k[x]), `A les textes « Bientôt » en ${l}`);
  }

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
