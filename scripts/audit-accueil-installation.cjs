#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « VRM SUR L'ÉCRAN D'ACCUEIL » (24 déc. 2026)   —   node scripts/audit-accueil-installation.cjs
//  Julien, 24 déc. : « comment installer sur l'écran d'accueil quand on est sur iPhone […] pareil pour ordi ». La règle
//  (src/parcoursNouveau/ecranAccueil.js) et sa place dans le parcours UNIQUE (src/parcoursNouveau/regle.js) :
//   A. le geste selon l'appareil réellement détecté : iPhone / iPad (même déguisé en Mac) ⇒ Partager ; Android ⇒ l'invite
//      native si offerte, sinon le menu ; ordinateur Chrome / Edge ⇒ l'invite, sinon l'icône de la barre ; Safari sur Mac ⇒
//      le Dock ; Firefox d'ordinateur ⇒ rien ; déjà installée ⇒ rien ;
//   B. le parcours : la page vient AVANT « Tout est prêt », une fois (vue ⇒ jamais reproposée), jamais comptée, jamais poussée
//      à l'ordinateur sans invite ; après elle : « Tout est prêt » ;
//   C. le lien de l'extension : UN réglage (EXTENSION_STORE_URL, src/extensionLien.js) ; vide ⇒ le zip ; une fiche du Chrome Web
//      Store bien formée ⇒ elle, pour Chrome (Brave, Vivaldi) et dans le parcours ; Edge garde SA boutique ;
//   D. le manifeste web : nom, couleurs, icônes 192 et 512 (et masquables) servies, icône Apple déclarée et servie ;
//   E. MUTATION : la même vérification, sur une règle affaiblie (« vue » ignorée, l'ordinateur sans invite poussé), ROUGIT.
//  Lecture seule (le mutant est écrit puis effacé à côté de la règle, le temps d'un import).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RAC = path.join(__dirname, '..');
let ko = 0, nOk = 0;
const dit = (bon, quoi, det) => { if (bon) nOk++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 240) : ''}`); };
const imp = (rel) => import(pathToFileURL(path.join(RAC, rel)).href);

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  ipadMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  chrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
};

function verifierParcours(R, E) {
  const fautes = [];
  const f = (bon, quoi) => { if (!bon) fautes.push(quoi); };
  const avec = (mode, vue = false) => ({ resultat: { etat: 'inutile' }, offre: { etat: 'fait' }, ecran: E.etatEcranAccueil(mode, vue) });
  const iphone = E.modeEcranAccueil({ ua: UA.iphoneSafari });
  const ordiInvite = E.modeEcranAccueil({ ua: UA.chrome, invitePrete: true });
  const ordi = E.modeEcranAccueil({ ua: UA.chrome });
  f(R.suivanteMontree('offre', avec(iphone)) === 'ecran', 'iPhone, pas vue : après l’offre ⇒ la page');
  f(R.suivanteMontree('offre', avec(ordiInvite)) === 'ecran', 'ordinateur avec invite : après l’offre ⇒ la page');
  f(R.suivanteMontree('offre', avec(iphone, true)) === 'pret', 'déjà vue ⇒ jamais reproposée');
  f(R.suivanteMontree('offre', avec(ordi)) === 'pret', 'ordinateur sans invite ⇒ jamais poussée');
  f(R.suivanteMontree('offre', avec(null)) === 'pret', 'déjà installée ⇒ rien');
  f(R.suivanteMontree('offre', { resultat: { etat: 'inutile' }, offre: { etat: 'fait' } }) === 'pret', 'sans état « ecran » (anciens appelants) ⇒ rien de changé');
  f(R.suivanteMontree('ecran', avec(iphone)) === 'pret', 'après la page ⇒ « Tout est prêt »');
  f(!R.ETAPES_A_FAIRE.includes('ecran'), 'jamais comptée (« Étape N sur 4 » ne change pas)');
  f(R.ETAPES_NOUVEAU.includes('ecran') && R.ETAPES_NOUVEAU.indexOf('ecran') === R.ETAPES_NOUVEAU.indexOf('pret') - 1, 'une page du parcours unique, juste avant « Tout est prêt »');
  f(R.etatsEtapes({}).ecran.etat === 'inutile', 'état par défaut : inutile (rien n’est poussé sans détection)');
  return fautes;
}

(async () => {
  const E = await imp('src/parcoursNouveau/ecranAccueil.js');
  const R = await imp('src/parcoursNouveau/regle.js');
  const L = await imp('src/extensionLien.js');

  console.log('── A. le geste selon l’appareil');
  const m = (o) => { const x = E.modeEcranAccueil(o); return x ? `${x.appareil}/${x.geste}` : 'rien'; };
  const cas = [
    [{ ua: UA.iphoneSafari }, 'iphone/partager', 'iPhone Safari'],
    [{ ua: UA.iphoneChrome }, 'iphone/partager', 'iPhone Chrome (Partager existe aussi)'],
    [{ ua: UA.ipadMac, toucherMax: 5 }, 'ipad/partager', 'iPad qui se dit Mac (tactile)'],
    [{ ua: UA.ipadMac, toucherMax: 0 }, 'mac/dock', 'Safari sur Mac ⇒ le Dock'],
    [{ ua: UA.android, invitePrete: true }, 'android/invite', 'Android avec l’invite native'],
    [{ ua: UA.android }, 'android/menu', 'Android sans invite ⇒ le menu ⋮'],
    [{ ua: UA.chrome, invitePrete: true }, 'ordinateur/invite', 'Chrome d’ordinateur avec l’invite'],
    [{ ua: UA.chrome }, 'ordinateur/barre', 'Chrome d’ordinateur sans invite ⇒ l’icône de la barre'],
    [{ ua: UA.edge }, 'ordinateur/barre', 'Edge sans invite ⇒ l’icône de la barre'],
    [{ ua: UA.firefox }, 'rien', 'Firefox d’ordinateur ⇒ rien (il n’installe pas d’app web)'],
    [{ ua: UA.iphoneSafari, installee: true }, 'rien', 'déjà installée (standalone) ⇒ rien'],
    [{ ua: UA.chrome, invitePrete: true, installee: true }, 'rien', 'déjà installée à l’ordinateur ⇒ rien'],
  ];
  for (const [o, att, nom] of cas) dit(m(o) === att, `${nom} : ${att}`, m(o));
  dit(E.ecranDansLeParcours(E.modeEcranAccueil({ ua: UA.chrome })) === false && E.ecranDansLeParcours(E.modeEcranAccueil({ ua: UA.iphoneSafari })) === true,
    'poussée sur un appareil tactile ou avec l’invite ; jamais à l’ordinateur sans invite');

  console.log('── B. le parcours unique');
  const fautes = verifierParcours(R, E);
  dit(!fautes.length, 'la page vient avant « Tout est prêt », une fois, jamais comptée, jamais poussée sans raison', fautes.join(' · '));

  console.log('── C. le lien de l’extension : un réglage');
  const FICHE = 'https://chromewebstore.google.com/detail/vrm/abcdefghijklmnopabcdefghijklmnop';
  dit(L.EXTENSION_STORE_URL === '' || L.ficheStoreValide(L.EXTENSION_STORE_URL), 'EXTENSION_STORE_URL vide ou une fiche bien formée (jamais un lien mort)');
  dit(L.lienAjouterExtension('') === '/VRM-extension.zip', 'vide ⇒ le zip');
  dit(L.lienAjouterExtension(FICHE) === FICHE && L.ajoutParBoutique(FICHE), 'rempli ⇒ la fiche du Chrome Web Store');
  dit(L.lienAjouterExtension('https://chromewebstore.google.com/detail/vrm/xyz') === '/VRM-extension.zip', 'mal recopié ⇒ le zip (jamais une 404)');
  const i = R.installationIci({ ua: UA.chrome, kagi: false, liens: { chrome: FICHE } });
  dit(i.mode === 'boutique' && i.lien === FICHE, 'parcours, Chrome : « Ajouter l’extension » ⇒ la fiche dès qu’elle est posée', JSON.stringify(i));
  const z = R.installationIci({ ua: UA.chrome, kagi: false, liens: {} });
  dit(z.mode === 'zip' && /VRM-extension\.zip/.test(z.lien), 'parcours, Chrome : sans fiche ⇒ le zip', JSON.stringify(z));
  // Edge garde SA boutique (décision tenue par audit-paquets-boutiques H : jamais la boutique d'un autre navigateur devinée).
  const e = R.installationIci({ ua: UA.edge, kagi: false, liens: { chrome: FICHE } });
  dit(e.mode === 'zip', 'parcours, Edge sans SA fiche ⇒ le zip (règle H d’audit-paquets-boutiques)', JSON.stringify(e));
  const servis = fs.readFileSync(path.join(RAC, 'src/navigateursServis.js'), 'utf8');
  dit(/chrome:\s*ficheStore\(\)/.test(servis), 'LIENS_BOUTIQUES.chrome lit le même réglage (src/navigateursServis.js)');

  console.log('── D. le manifeste web et l’icône Apple');
  const man = JSON.parse(fs.readFileSync(path.join(RAC, 'public/manifest.webmanifest'), 'utf8'));
  dit(man.name && man.short_name && man.display === 'standalone' && man.start_url && man.theme_color && man.background_color, 'nom, affichage standalone, couleurs', JSON.stringify({ n: man.name, d: man.display }));
  const icones = man.icons || [];
  const servie = (src) => fs.existsSync(path.join(RAC, 'public', src.replace(/^\//, '')));
  dit(['192x192', '512x512'].every((t) => icones.some((i) => i.sizes === t && (i.purpose || 'any').includes('any') && servie(i.src))), 'icônes 192 et 512 déclarées ET servies');
  dit(icones.some((i) => /maskable/.test(i.purpose || '') && servie(i.src)), 'une icône masquable servie (Android)');
  dit(icones.every((i) => servie(i.src)), 'chaque icône déclarée existe', icones.filter((i) => !servie(i.src)).map((i) => i.src).join(', '));
  const html = fs.readFileSync(path.join(RAC, 'index.html'), 'utf8');
  const apple = /<link[^>]+rel="apple-touch-icon"[^>]+href="([^"]+)"/.exec(html) || /<link[^>]+href="([^"]+)"[^>]+rel="apple-touch-icon"/.exec(html);
  dit(!!apple && servie(apple[1].split('?')[0]), 'icône Apple déclarée dans index.html et servie', apple && apple[1]);
  dit(/rel="manifest"/.test(html), 'le manifeste est déclaré');

  console.log('── E. mutation : une règle affaiblie rougit');
  const src = fs.readFileSync(path.join(RAC, 'src/parcoursNouveau/regle.js'), 'utf8');
  const mutants = [
    ['« vue » ignorée', src.replace("etats.ecran.etat === 'afaire' && etats.ecran.pousse", "etats.ecran.etat !== 'inutile' && etats.ecran.pousse")],
    ['l’ordinateur sans invite poussé', src.replace("etats.ecran.etat === 'afaire' && etats.ecran.pousse", "etats.ecran.etat === 'afaire'")],
    ['comptée parmi les étapes', src.replace("ETAPES_A_FAIRE = Object.freeze(['plateformes', 'extension', 'comptes', 'offre'])", "ETAPES_A_FAIRE = Object.freeze(['plateformes', 'extension', 'comptes', 'offre', 'ecran'])")],
  ];
  for (const [nom, code] of mutants) {
    if (code === src) { dit(false, `mutant « ${nom} » : le motif n’a pas été trouvé (la règle a changé de forme)`); continue; }
    const f = path.join(RAC, 'src/parcoursNouveau', `.mutant-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
    fs.writeFileSync(f, code);
    try { const M = await import(pathToFileURL(f).href); dit(verifierParcours(M, E).length > 0, `mutant « ${nom} » : la vérification ROUGIT`); }
    finally { fs.rmSync(f, { force: true }); }
  }

  console.log(`\n${nOk} ✅, ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
