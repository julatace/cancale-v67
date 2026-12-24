#!/usr/bin/env node
// Fabrique les DEUX paquets de l'extension à partir de `vinted-sync-extension/` :
//  · public/VRM-extension.zip — celui que l'app propose : il se dézippe en UN
//    dossier au nom stable (`VRM-extension/`), qui remplace l'ancien au même
//    endroit (règle §2.6) ;
//  · public/VRM-extension-webstore.zip (15 déc.) et `--store <chemin>` : le paquet du Chrome Web Store ; la boutique exige
//    `manifest.json` À LA RACINE du zip, sans dossier autour. Le MÊME paquet
//    sert Microsoft Edge Add-ons et Opera Add-ons (moteur Chromium) ;
//  · le paquet Firefox (`--firefox <chemin>`, addons.mozilla.org — ordinateur
//    ET Firefox pour Android) : manifeste adapté par `manifesteFirefox`, plus
//    `compat-firefox.js` en tête de chaque script.
//  · Orion iPhone/iPad (`--orion <chemin.xpi>`) : WebExtension MV2 à la racine,
//    page de fond non persistante, adaptateur d’API et injection de page différée.
// Mêmes fichiers de code,
//    octet pour octet (`audit-extension-navigateurs.cjs` le vérifie).
// Les deux portent exactement les mêmes fichiers (`audit-extension-zip.cjs`
// vérifie le premier octet pour octet contre la source).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const racine = path.join(__dirname, '..');
const src = path.join(racine, 'vinted-sync-extension');
const args = process.argv.slice(2);
const iStore = args.indexOf('--store');
const store = iStore >= 0 ? path.resolve(args[iStore + 1] || '') : '';
const iFx = args.indexOf('--firefox');
const firefox = iFx >= 0 ? path.resolve(args[iFx + 1] || '') : '';
const iSa = args.indexOf('--safari');
const safari = iSa >= 0 ? path.resolve(args[iSa + 1] || '') : '';
const iOrion=args.indexOf('--orion');
const orionPublic=path.join(racine,'public','VRM-Orion.xpi');
// (26 nov.) `--sans-public` : rien n'est écrit dans public/ (ni VRM-extension.zip, ni les paquets Orion sauf `--orion`
// donné). Pour les audits : audit-extension-navigateurs régénérait public/ (rm puis zip) pendant que d'autres audits,
// lancés à côté (lancer-audits, 4 à la fois), y LISAIENT le zip servi — absent ou à moitié écrit le temps de la fenêtre.
const sansPublic = args.includes('--sans-public');
const orion=iOrion>=0?path.resolve(args[iOrion+1]||''):(sansPublic?'':orionPublic);
const COMPAT = 'compat-firefox.js';

// ── LE MANIFESTE FIREFOX (Firefox 128+, ordinateur et Android) ─────────────
// Ce qui change, et pourquoi — rien d'autre n'est touché :
//  · `background.scripts` au lieu de `service_worker` : Firefox n'exécute pas
//    de service worker d'extension, il charge une page de fond (mêmes API) ;
//  · `browser_specific_settings` : l'identifiant stable (addons.mozilla.org
//    l'exige) et la version minimale — 128, la première qui accepte
//    `world: "MAIN"` (scripts de Leboncoin et Vestiaire) ; la DÉCLARATION des
//    données transmises, exigée de toute nouvelle extension ;
//  · `externally_connectable` retiré : Firefox ne le connaît pas. La connexion
//    de l'extension passe alors par le pont de la page (`adresse`, bridge.js),
//    toujours ADRESSÉE à cette extension par son identifiant ;
//  · `compat-firefox.js` en tête de chaque script qui parle à `chrome.*`
//    (jamais dans ceux du monde de la page : ils n'ont pas `chrome`).
const ID_FIREFOX = 'vrm@vrm.center';
function manifesteFirefox(m) {
  const f = JSON.parse(JSON.stringify(m));
  const fond = f.background && f.background.service_worker;
  f.background = { scripts: [COMPAT, fond || 'background.js'] };
  delete f.externally_connectable;
  delete f.minimum_chrome_version;   // 5.371 : clé de Chrome seulement (Firefox l'ignorerait avec un avertissement)
  f.browser_specific_settings = {
    gecko: {
      id: ID_FIREFOX,
      // 140 : la première qui lit `data_collection_permissions` (validateur
      // de Mozilla 10.15, 31 oct.) ; Android : 142.
      strict_min_version: '140.0',
      data_collection_permissions: {
        required: ['authenticationInfo', 'personallyIdentifyingInfo', 'personalCommunications', 'financialAndPaymentInfo', 'websiteContent', 'websiteActivity'],
      },
    },
    gecko_android: { strict_min_version: '142.0' },
  };
  for (const cs of f.content_scripts || []) {
    if (cs.world === 'MAIN') continue;
    if (Array.isArray(cs.js) && cs.js[0] !== COMPAT) cs.js = [COMPAT, ...cs.js];
  }
  return f;
}

// ── LE MANIFESTE SAFARI (Mac et iPhone, 20 octobre) ─────────────────────────
// Safari n'installe pas un zip : il faut une app conteneur, faite sur un Mac
// avec Xcode (`xcrun safari-web-extension-converter VRM-safari/`), signée par
// un compte développeur Apple (docs/boutiques-extension.md). Ce paquet est le
// DOSSIER prêt à passer au convertisseur. Ce qui change (source : données de
// compatibilité de MDN, browser-compat-data) :
//  · `background.scripts` + `persistent: false` : Safari iOS n'accepte qu'un
//    fond NON persistant (service worker, ou page non persistante) ; la page
//    permet de poser `compat-firefox.js` devant, comme Firefox ;
//  · `downloads` retiré des permissions : Safari ne l'a pas (le bordereau a
//    deux autres portes : l'API Vinted et inject.js) ;
//  · `strict_min_version` 16.4 : le premier Safari où le fond déclare son type ;
//    le monde MAIN des scripts de contenu n'arrive qu'en Safari 18 — avant,
//    lbc-inject.js et vc-inject.js se posent eux-mêmes dans la page ;
//  · `externally_connectable` GARDÉ : Safari le prend en charge (matches seuls).
function manifesteSafari(m) {
  const f = JSON.parse(JSON.stringify(m));
  const fond = f.background && f.background.service_worker;
  f.background = { scripts: [COMPAT, fond || 'background.js'], persistent: false };
  f.permissions = (f.permissions || []).filter((p) => p !== 'downloads' && p !== 'notifications');   // 5.440 : Safari n'a pas chrome.notifications (repli : rien n'est montré)
  delete f.minimum_chrome_version;
  f.browser_specific_settings = { safari: { strict_min_version: '16.4' } };
  for (const cs of f.content_scripts || []) {
    if (cs.world === 'MAIN') continue;
    if (Array.isArray(cs.js) && cs.js[0] !== COMPAT) cs.js = [COMPAT, ...cs.js];
  }
  return f;
}
// Orion iOS: legacy WebExtension import, no Chrome service worker or MAIN
// declaration. Preserve the shared runtime; use its page relay and own API shim.
// Le texte d'un message `_locales/fr` du paquet (le nom, le résumé) : le manifeste d'Orion l'écrit en clair.
function messageLocale(cle, langue) {
  const t = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', '_locales', langue || 'fr', 'messages.json'), 'utf8'));
  if (!t[cle] || !t[cle].message) throw new Error('_locales/' + (langue || 'fr') + ' : message « ' + cle + ' » absent');
  return t[cle].message;
}
function manifesteOrion(m){
 const f=JSON.parse(JSON.stringify(m));
 // (23 déc., Web Store en 5 langues) Le manifeste commun dit `__MSG_nom__` / `__MSG_description__` (dossier `_locales`) ;
 // Orion n'en reçoit NI le dossier NI la clé `default_locale` : le nom et le résumé français y sont écrits en clair, son
 // manifeste reste celui de la référence installable (scripts/tests/orion-base-validee.py).
 for(const k of ['name','description']){const r=/^__MSG_(\w+)__$/.exec(String(f[k]||''));if(r)f[k]=messageLocale(r[1]);}
 delete f.default_locale;
 f.manifest_version=2;
 delete f.minimum_chrome_version; delete f.content_security_policy;   /* 5.371 : MV2 attend une chaîne ; la politique par défaut d'une MV2 suffit */
 f.background={scripts:['compat-orion.js',m.background.service_worker],persistent:false};
 // (17 nov., train : 5.400) les droits d'hôte ajoutés par la 5.400 (`i.ebayimg.com` : empreintes des photos eBay ; Vestiaire en
 // fond) n'entrent PAS dans Orion : son manifeste reste celui de la référence installable (scripts/tests/orion-base-validee.py) ;
 // sur iPhone ces lectures de fond restent « pas su » (les scripts de page Vestiaire, eux, y sont déjà).
 f.permissions=[...new Set([...(m.permissions||[]).filter(p=>!['scripting','downloads','contextMenus','power','notifications','unlimitedStorage','offscreen'].includes(p)),...(m.host_permissions||[])])].filter(p=>!['https://i.ebayimg.com/*','https://*.vestiairecollective.com/*'].includes(p));
 // (12 déc., extension-robuste) `unlimitedStorage` (5.626) n'entre pas non plus : le manifeste Orion reste celui de la référence installable.
 delete f.host_permissions;delete f.externally_connectable;delete f.optional_host_permissions;   /* 5.486 : la lecture d'un autre outil (droit facultatif, `scripting`) n'existe pas sur Orion */
 f.browser_action=f.action;delete f.action;if(!f.browser_action.default_popup)f.browser_action.default_popup='popup.html';   /* 5.370 : Orion (pas de clic droit) garde la fenêtre de l'icône */
 // 31 oct. : Orion sur iPhone a refusé le paquet. On ne garde que ce qu'un
 // lecteur WebExtension ancien connaît : l'identifiant, sans
 // `data_collection_permissions` (clé de 2025 propre à addons.mozilla.org).
 f.browser_specific_settings={gecko:{id:'vrm@vrm.center'}};
 f.web_accessible_resources=[...new Set((m.web_accessible_resources||[]).flatMap(x=>x.resources||[]))];
 f.content_scripts=(m.content_scripts||[]).filter(c=>!(c.world==='MAIN'&&(c.js||[]).includes('inject.js'))).map(c=>{
  const n={...c};delete n.world;n.js=['compat-orion.js',...(n.js||[])];return n;
 });
 // ⚠️ (23 déc., Julien : « Orion ne veut pas installer l'extension ») LES 12 PAYS VINTED EN EUROS (5.771, `payseuro`) N'ENTRENT
 // PAS DANS ORION : c'est le SEUL changement de son manifeste depuis la 5.764, et la seule chose qu'Orion lit à l'installation qui ait
 // bougé ; la règle tenue depuis le 31 oct. (un refus sur une clé ajoutée) est « le manifeste Orion reste celui de la référence
 // installable ». Chrome, Firefox, Safari les gardent (manifeste commun inchangé). Sur iPhone : vinted.fr/.com/.it/.de comme avant.
 const PAYS_EURO_HORS_ORION=['be','nl','es','pt','at','lu','ie','fi','sk','lt','gr','hr'].map(d=>'https://*.vinted.'+d+'/*');
 f.permissions=f.permissions.filter(p=>!PAYS_EURO_HORS_ORION.includes(p));
 for(const c of f.content_scripts)c.matches=(c.matches||[]).filter(h=>!PAYS_EURO_HORS_ORION.includes(h));
 f.content_scripts.unshift({matches:['https://*.vinted.fr/*','https://*.vinted.com/*','https://*.vinted.it/*','https://*.vinted.de/*','https://*.leboncoin.fr/*','https://*.vestiairecollective.com/*'],js:['compat-orion.js','orion-main.js'],run_at:'document_start',all_frames:false});
 return f;
}
// 5.361 (canal privé sur Orion) : orion-main.js reçoit la source d'inject.js, à
// poser EN LIGNE (exécutée à document_start, avant toute page). Le marqueur
// manquant ⇒ erreur : un paquet Orion sans capteur en ligne retomberait en
// silence sur le canal « douteux ».
function sourcesEnLigne(fichierMain,dossier){
 const t=fs.readFileSync(fichierMain,'utf8');const marque='null;/*__VRM_SOURCES_PAGE__*/';
 if(!t.includes(marque))throw new Error('orion-main.js : marqueur des sources en ligne introuvable');
 const sources={'inject.js':fs.readFileSync(path.join(dossier,'inject.js'),'utf8')};
 // 5.374 (13 nov., « la vente Vestiaire mal captée sur Orion iPhone ») : le capteur Vestiaire
 // aussi, EN LIGNE — posé par une balise `src`, il arrivait après les premières requêtes de la
 // page et ne voyait jamais la liste des ventes. Présent dans l'extension ⇒ obligatoire ici.
 const vc=path.join(dossier,'vc-inject.js');
 if(fs.existsSync(vc))sources['vc-inject.js']=fs.readFileSync(vc,'utf8');
 fs.writeFileSync(fichierMain,t.replace(marque,()=>JSON.stringify(sources)+';'));
}
// La fenêtre de l'icône charge ses scripts elle-même : la compatibilité d'abord.
function compatDansPopup(dossier) {
  const ph = path.join(dossier, 'popup.html');
  const html = fs.readFileSync(ph, 'utf8');
  if (html.includes(COMPAT)) return;
  const n = html.replace(/<script\b/i, `<script src="${COMPAT}"></script>\n<script`);
  if (n === html) throw new Error('popup.html : aucune balise <script> où poser la compatibilité');
  fs.writeFileSync(ph, n);
}

// Les droits du poste de construction ne doivent pas voyager dans le ZIP.
// Un fichier 0600 extrait par un fournisseur de fichiers peut devenir illisible
// depuis un autre contexte iOS. Le contenu reste privé côté stockage source.
function preparerArchive(dossier) {
  fs.chmodSync(dossier, 0o755);
  for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
    const fichier = path.join(dossier, entree.name);
    if (entree.isDirectory()) preparerArchive(fichier);
    else if (entree.isFile()) fs.chmodSync(fichier, 0o644);
    else throw new Error('Ressource non régulière dans le paquet : ' + entree.name);
  }
}

// ── LE PAQUET DU CHROME WEB STORE (15 déc., décision de Julien : « non répertoriée », mises à jour seules) ──────────
// `public/VRM-extension-webstore.zip` : `manifest.json` À LA RACINE (la boutique l'exige ; le zip « un dossier » de §2.6
// reste celui qu'on installe à la main), les MÊMES fichiers que `public/VRM-extension.zip` octet pour octet, sans
// README.md (documentation interne). Date fixe et ordre trié : deux fabrications du même code donnent le même zip (pas de
// faux changement dans le dépôt, la boutique reçoit les mêmes octets). Vérifié par `audit-web-store.cjs` et
// `audit-extension-zip.cjs` §8 ; outil de Julien : `scripts/paquet-web-store.cjs`.
const WEBSTORE_PUBLIC = path.join(racine, 'public', 'VRM-extension-webstore.zip');
const WEBSTORE_HORS = new Set(['README.md']);
const WEBSTORE_DATE = new Date('2026-01-01T00:00:00Z');
function paquetWebStore(source, sortieZip) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-webstore-'));
  try {
    const d = path.join(t, 'paquet');
    fs.cpSync(source, d, { recursive: true });
    for (const f of WEBSTORE_HORS) fs.rmSync(path.join(d, f), { force: true });
    preparerArchive(d);
    const dater = (x) => { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const f = path.join(x, e.name); if (e.isDirectory()) dater(f); fs.utimesSync(f, WEBSTORE_DATE, WEBSTORE_DATE); } fs.utimesSync(x, WEBSTORE_DATE, WEBSTORE_DATE); };
    dater(d);
    // (23 déc.) L'ordre COMPLET, trié à chaque niveau (dossier puis son contenu) : `zip -r` suivait l'ordre du disque dans les
    // sous-dossiers (_locales/…), qui n'est pas le même d'une machine à l'autre — le zip de la CI différait du zip livré
    // (« mêmes contenus », autre ordre). La liste explicite, sans -r : chaque dossier une entrée, puis ses fichiers.
    const fichiers = [];
    const lister = (rel) => { for (const n of fs.readdirSync(path.join(d, rel)).sort()) { const r = rel ? rel + '/' + n : n; if (fs.statSync(path.join(d, r)).isDirectory()) { fichiers.push(r + '/'); lister(r); } else fichiers.push(r); } };
    lister('');
    fs.rmSync(sortieZip, { force: true });
    execFileSync('zip', ['-qX', sortieZip, ...fichiers], { cwd: d, env: { ...process.env, TZ: 'UTC' } });
    return sortieZip;
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// ── LE PAQUET DU CANAL TEST (22 déc., Julien : « une version test et une version pour tout le monde ») ───────────────
// `public/VRM-extension-test.zip` : le MÊME code que `public/VRM-extension.zip`, dans le MÊME dossier `VRM-extension/`
// (il remplace la version publique au même endroit : jamais deux VRM à la fois dans un Chrome), avec QUATRE changements
// seulement, tous de numéro ou de nom :
//   · manifest.json : `version` X.Y.(900+Z), `name` suivi de « (test) » ;
//   · background.js `CODE_VERSION`, lbc-inject.js `CAPTEUR_VERSION`, lbc-relay.js `relaisVersion` : le même numéro.
// Le canal se lit dans ce numéro (`CANAL_EXT`, background.js : dernier chiffre ≥ 900 ⇒ test). Le contenu du paquet test
// découle donc du contenu public, octet pour octet : un numéro de test ne désigne jamais deux contenus tant que le
// numéro public n'en désigne qu'un (règle des versions publiées, §6). Un numéro PUBLIC n'atteint jamais 900 (l'audit le refuse).
// Mode d'emploi : docs/passation/2026-12-22-canal-test.md ; vérifié par scripts/audit-canal-test.cjs et audit-extension-zip §10.
const TEST_PUBLIC = path.join(racine, 'public', 'VRM-extension-test.zip');
const TEST_DECALAGE = 900;
function versionTest(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || ''));
  if (!m || Number(m[3]) >= TEST_DECALAGE) throw new Error('version publique invalide pour le canal test : ' + v);
  return `${m[1]}.${m[2]}.${TEST_DECALAGE + Number(m[3])}`;
}
// Les quatre changements, appliqués à une COPIE du dossier (jamais à la source). Une ligne attendue absente ⇒ erreur.
function versTest(dossier) {
  const pm = path.join(dossier, 'manifest.json');
  const m = JSON.parse(fs.readFileSync(pm, 'utf8'));
  const vPub = m.version, vTest = versionTest(vPub);
  const brutM = fs.readFileSync(pm, 'utf8');
  const nM = brutM.replace(`"version": "${vPub}"`, `"version": "${vTest}"`).replace(`"name": "${m.name}"`, `"name": "${m.name} (test)"`);
  if (nM === brutM || !nM.includes(`"version": "${vTest}"`) || !nM.includes('(test)"')) throw new Error('canal test : manifeste non modifiable');
  fs.writeFileSync(pm, nM);
  for (const [f, avant, apres] of [
    ['background.js', `const CODE_VERSION = '${vPub}'`, `const CODE_VERSION = '${vTest}'`],
    ['lbc-inject.js', `CAPTEUR_VERSION='${vPub}'`, `CAPTEUR_VERSION='${vTest}'`],
    ['lbc-relay.js', `relaisVersion:'${vPub}'`, `relaisVersion:'${vTest}'`],
  ]) {
    const pf = path.join(dossier, f);
    const t = fs.readFileSync(pf, 'utf8');
    if (t.split(avant).length !== 2) throw new Error(`canal test : ${f} ne porte pas une fois « ${avant} »`);
    fs.writeFileSync(pf, t.replace(avant, apres));
  }
  return vTest;
}
function paquetTest(source, sortieZip) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-test-'));
  try {
    const d = path.join(t, 'VRM-extension');
    fs.cpSync(source, d, { recursive: true });
    const v = versTest(d);
    preparerArchive(d);
    fs.rmSync(sortieZip, { force: true });
    execFileSync('zip', ['-qrX', sortieZip, 'VRM-extension'], { cwd: t });
    return v;
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// (8 nov.) Les fonctions de manifeste servent aussi `paquets-boutiques.cjs`
// (paquets des boutiques, sans toucher public/) : on les exporte, et le zip
// ne se fabrique que lorsque CE script est lancé.
module.exports = { messageLocale, manifesteFirefox, manifesteSafari, compatDansPopup, preparerArchive, COMPAT, ID_FIREFOX, sourcesEnLigne, paquetWebStore, WEBSTORE_PUBLIC, WEBSTORE_HORS, versionTest, versTest, paquetTest, TEST_PUBLIC, TEST_DECALAGE };
if (require.main === module) {
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-zip-'));
try {
  const dossier = path.join(tmp, 'VRM-extension');
  fs.cpSync(src, dossier, { recursive: true });
  preparerArchive(dossier);
  if (!sansPublic) {
    const sortie = path.join(racine, 'public', 'VRM-extension.zip');
    fs.rmSync(sortie, { force: true });
    execFileSync('zip', ['-qrX', sortie, 'VRM-extension'], { cwd: tmp });
    console.log('✓', path.relative(racine, sortie));
    // 8 déc. (Julien : « C'est juste pour copier, un peu comme avec Vintex ») : la PETITE, « VRM Kops », est un COPIEUR à
    // part (vrm-kops-copieur/ : aucune connexion, aucun clic, aucune requête) ; un seul dossier `VRM-Kops/`.
    const dk = path.join(tmp, 'VRM-Kops');
    fs.cpSync(path.join(racine, 'vrm-kops-copieur'), dk, { recursive: true });
    preparerArchive(dk);
    const sortieK = path.join(racine, 'public', 'VRM-Kops.zip');
    fs.rmSync(sortieK, { force: true });
    execFileSync('zip', ['-qrX', sortieK, 'VRM-Kops'], { cwd: tmp });
    console.log('✓', path.relative(racine, sortieK), '(la petite : VRM Kops)');
    // 15 déc. : le paquet du Chrome Web Store, même source, même version (manifest.json à la racine).
    paquetWebStore(src, WEBSTORE_PUBLIC);
    console.log('✓', path.relative(racine, WEBSTORE_PUBLIC), '(Chrome Web Store : manifest.json à la racine)');
    // 22 déc. : le paquet du CANAL TEST, même source, numéro X.Y.(900+Z), même dossier VRM-extension/.
    const vT = paquetTest(src, TEST_PUBLIC);
    console.log('✓', path.relative(racine, TEST_PUBLIC), `(canal test : ${vT}, proposé aux testeurs seuls)`);
  }
  if (store) {
    // README : documentation interne, inutile à la boutique. (15 déc.) Le même paquet que public/VRM-extension-webstore.zip.
    paquetWebStore(src, store);
    console.log('✓', store, '(Chrome Web Store, Edge, Opera : manifest.json à la racine)');
  }
  if (firefox) {
    const fx = path.join(tmp, 'firefox');
    fs.cpSync(dossier, fx, { recursive: true });
    fs.rmSync(path.join(fx, 'README.md'), { force: true });
    fs.copyFileSync(path.join(__dirname, 'extension-firefox', COMPAT), path.join(fx, COMPAT));
    const m = JSON.parse(fs.readFileSync(path.join(fx, 'manifest.json'), 'utf8'));
    fs.writeFileSync(path.join(fx, 'manifest.json'), JSON.stringify(manifesteFirefox(m), null, 2) + '\n');
    compatDansPopup(fx);
    preparerArchive(fx);
    fs.rmSync(firefox, { force: true });
    execFileSync('zip', ['-qrX', firefox, ...fs.readdirSync(fx)], { cwd: fx });
    console.log('✓', firefox, '(Firefox ordinateur et Android : addons.mozilla.org)');
  }
  if (safari) {
    const sa = path.join(tmp, 'VRM-safari');
    fs.cpSync(dossier, sa, { recursive: true });
    fs.rmSync(path.join(sa, 'README.md'), { force: true });
    fs.copyFileSync(path.join(__dirname, 'extension-firefox', COMPAT), path.join(sa, COMPAT));
    const m = JSON.parse(fs.readFileSync(path.join(sa, 'manifest.json'), 'utf8'));
    fs.writeFileSync(path.join(sa, 'manifest.json'), JSON.stringify(manifesteSafari(m), null, 2) + '\n');
    compatDansPopup(sa);
    preparerArchive(sa);
    fs.rmSync(safari, { force: true });
    // Un zip qui se dézippe en UN dossier (`VRM-safari/`) : c'est ce dossier
    // qu'on donne au convertisseur d'Apple.
    execFileSync('zip', ['-qrX', safari, 'VRM-safari'], { cwd: tmp });
    console.log('✓', safari, '(Safari Mac et iPhone : dossier à convertir avec Xcode)');
  }
  if(orion){
    const o=path.join(tmp,'orion');fs.cpSync(dossier,o,{recursive:true});fs.rmSync(path.join(o,'README.md'),{force:true});
    for(const nom of ['compat-orion.js','orion-main.js'])fs.copyFileSync(path.join(__dirname,'extension-orion',nom),path.join(o,nom));
    // 5.361 : le capteur Vinted EN LIGNE (canal privé sûr sur Orion, voir orion-main.js) ; 5.374 : et Vestiaire.
    sourcesEnLigne(path.join(o,'orion-main.js'),o);
    if(!fs.readFileSync(path.join(o,'orion-main.js'),'utf8').includes('CANCALE_VC'))throw new Error('paquet Orion : le capteur Vestiaire n’est pas posé en ligne');
    const m=JSON.parse(fs.readFileSync(path.join(o,'manifest.json'),'utf8'));
    fs.writeFileSync(path.join(o,'manifest.json'),JSON.stringify(manifesteOrion(m),null,2)+'\n');fs.rmSync(path.join(o,'_locales'),{recursive:true,force:true});
    const ph=path.join(o,'popup.html');fs.writeFileSync(ph,fs.readFileSync(ph,'utf8').replace(/<script\b/i,'<script src="compat-orion.js"></script>\n<script'));
    preparerArchive(o);
    fs.rmSync(orion,{force:true});execFileSync('zip',['-qrX',orion,...fs.readdirSync(o)],{cwd:o});
    if(orion===orionPublic){
      fs.copyFileSync(orion,path.join(racine,'public','VRM-Orion.zip'));
      // 31 oct. : le MÊME contenu, mais qui se dézippe en UN dossier
      // `VRM-Orion/` (manifest.json à sa racine) : dans Fichiers, toucher le zip
      // donne le dossier, qu'Orion installe comme une extension « depuis des
      // fichiers locaux ».
      const od=path.join(tmp,'VRM-Orion');fs.cpSync(o,od,{recursive:true});preparerArchive(od);
      const dz=path.join(racine,'public','VRM-Orion-dossier.zip');
      fs.rmSync(dz,{force:true});execFileSync('zip',['-qrX',dz,'VRM-Orion'],{cwd:tmp});
      console.log('✓',path.relative(racine,dz),'(Orion iPhone/iPad : un dossier VRM-Orion)');
      const notice=path.join(racine,'public','VRM-Orion-installation.txt');
      if(fs.existsSync(notice))fs.writeFileSync(notice,fs.readFileSync(notice,'utf8').replace(/^Version du moteur VRM : .*$/m,'Version du moteur VRM : '+m.version));
    }
    console.log('✓',orion,'(Orion iPhone/iPad : archive WebExtension, manifest.json à la racine ; appareil réel à vérifier)');
  }

} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
