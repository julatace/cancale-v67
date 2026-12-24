#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES IMAGES DU CHROME WEB STORE — `docs/web-store/images/` (24 déc. 2026)
//
//  Accord de Julien du 24 déc. : « OK pour refaire les captures du store ». Celles du 15 et du 23 déc. montraient
//  l'ancien design (tuiles, l'ancien noir, « paire »), Leboncoin et Vestiaire comme disponibles, et une capture dont
//  le cadre dépassait le bas de l'image (le texte de l'app passait sous le bord). Ce script les refait :
//
//   · capture-1…4 (1280 × 800) : la VRAIE app (dist/, copié puis retouché), en MODE EXEMPLE (src/exempleDonnees.js : données
//     inventées, photos libres de public/exemple/), apparence PAR DÉFAUT (sombre, aucun choix posé), le bandeau
//     « Exemple » retiré de l'image (la légende dit « Données d'exemple ») ;
//   · capture-5-extension : le VRAI panneau (onglet Ventes) de l'extension (vrm-ui.js, vrm-mots.js, vrm-accueil.js, vrm-badge.js…) relié
//     au VRAI background.js (scripts/_fond-vm.cjs, via scripts/bancs/_pont-panneau.cjs), base inventée, comptes
//     neutres, sur une page de dressing INVENTÉE sans aucune marque de site ;
//   · tuile-440x280.png, tuile-1400x560.png ; icone-128.png vérifiée (contenu 96 px centré, marge transparente de
//     16 px, comme Google le conseille) et refaite seulement si elle ne l'est pas.
//
//  Retouches du 24 déc. (après avoir REGARDÉ les images) : un écran encore en squelette arrête le script ; le voyant
//  « Extension éteinte » et la bande « Extension jamais vue » (vrais pour la machine du banc, faux pour le produit) sont
//  retirés de l'image, jamais remplacés par un faux « connectée » ; Ventes montre « Toutes » (Vinted ET eBay) avec les
//  colonnes essentielles ; le panneau s'ouvre sur SES ventes (comptes déjà acceptés, titres tirés de SA photo), rendu à ×2,
//  dans le même cadre que les écrans de l'app (légende en haut, image entière).
//
//  VINTED ET eBAY, JAMAIS LEBONCOIN NI VESTIAIRE. Le 24 déc., Julien a dit « Oui, ouvre eBay » ; le réglage
//  (`PLATEFORMES_POUR_TOUS`, api/_lib/plateformes-ouvertes.js) est peut-être encore sur sa branche. Le build des captures
//  l'ouvre donc dans une COPIE du build (dist/ copié puis retouché ; aucun fichier du dépôt modifié) et ajoute au mode
//  exemple quelques lignes
//  eBay INVENTÉES (un compte, deux commandes, trois annonces) ; Leboncoin et Vestiaire restent « Bientôt » : le mode
//  exemple n'en a aucune ligne (`ligneDUnSiteFerme`). Le jour où eBay est ouvert sur `main`, la retouche ne change
//  rien à ce réglage-là.
//
//  Aucune requête ne sort : l'app est servie par localhost, tout autre hôte est coupé (et le script rougit si la base
//  de VRM ou vrm.center est approchée) ; le panneau est servi sur place.
//
//    npm run build && node scripts/captures-store.cjs   (les 5 langues : fr, puis en-, es-, it-, de-)
//    node scripts/captures-store.cjs --langue fr        (une seule)
//    node scripts/captures-store.cjs --dist <dossier>   (un autre build que dist/)
//    node scripts/captures-store.cjs --sortie <dossier> (ailleurs que docs/web-store/images/)
//  Chromium du banc : /opt/pw-browsers/chromium. REGARDER chaque image avant de la garder (CLAUDE.md §6.2).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const TOUTES = ['fr', 'en', 'es', 'it', 'de'];
const LANGUE = arg('--langue', 'toutes');
const LANGUES = LANGUE === 'toutes' ? TOUTES : [LANGUE];
if (!LANGUES.every((l) => TOUTES.includes(l))) { console.error('--langue fr|en|es|it|de|toutes'); process.exit(1); }
const SORTIE = path.resolve(arg('--sortie', path.join(RACINE, 'docs', 'web-store', 'images')));
const CHROMIUM = process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const PORT = Number(process.env.PORT_CAPTURES_STORE) || 10179;
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));

// ── Couleurs de la composition : le noir de l'app (v4, CLAUDE.md §3 « Palette », 10 déc.), texte blanc, gris doux.
//    AUCUNE couleur d'accent ajoutée : la seule couleur de l'image est celle de l'app elle-même.
const FOND = '#0B0B0D', CARTE = '#17171A', ENCRE = '#F4F4F5', ENCRE2 = '#A1A1AA', FILET = 'rgba(255,255,255,.10)';

const TEXTES = {
  fr: {
    ecrans: [
      { tab: 'journee', titre: 'Ta journée de revendeur, en un coup d’œil.', sous: 'Ventes, colis, argent : ce que l’extension lit sur Vinted et eBay arrive ici.' },
      { tab: 'ventes', titre: 'Toutes tes ventes, Vinted et eBay.', sous: 'Chaque vente avec son article, son état et son bordereau.' },
      { tab: 'garage', titre: 'Ton stock, un numéro par article.', sous: 'Chaque article garde son numéro de rangement, sur chaque site.' },
      { tab: 'annonces', titre: 'Tes annonces en ligne, compte par compte.', sous: 'Prix, articles qui dorment, offres : tout est rangé.' },
    ],
    exemple: 'Données d’exemple',
    carteTitre: 'Sur Vinted, un panneau. Rien de plus.',
    carteSous: 'Touche le logo VRM : ventes, annonces, messages. VRM n’agit que pour le compte ouvert, 50 actions par heure au plus.',
    illustration: 'Page de démonstration — données inventées',
    dressing: 'Mon dressing', articles: '8 articles',
    tuileSous: 'L’outil du revendeur.', tuileSites: 'Vinted et eBay',
  },
  en: {
    ecrans: [
      { tab: 'journee', titre: 'Your reseller day, at a glance.', sous: 'Sales, parcels, money: what the extension reads on Vinted and eBay lands here.' },
      { tab: 'ventes', titre: 'All your sales, Vinted and eBay.', sous: 'Every sale with its item, its status and its shipping label.' },
      { tab: 'garage', titre: 'Your stock, one number per item.', sous: 'Every item keeps its storage number, on every site.' },
      { tab: 'annonces', titre: 'Your live listings, account by account.', sous: 'Prices, slow movers, offers: all sorted.' },
    ],
    exemple: 'Sample data',
    carteTitre: 'On Vinted, one panel. Nothing more.',
    carteSous: 'Tap the VRM logo: sales, listings, messages. VRM only acts for the open account, 50 actions per hour at most.',
    illustration: 'Demo page — invented data',
    dressing: 'My wardrobe', articles: '8 items',
    tuileSous: 'The reseller’s toolkit.', tuileSites: 'Vinted and eBay',
  },
  // L'app reste en FRANÇAIS dans l'image (le choix de la langue est caché au lancement : `CHOIX_LANGUE_OUVERT`), seules
  // les légendes sont traduites — comme le 23 déc.
  es: {
    ecrans: [
      { tab: 'journee', titre: 'Tu día de revendedor, de un vistazo.', sous: 'Ventas, paquetes, dinero: lo que la extensión lee en Vinted y eBay llega aquí.' },
      { tab: 'ventes', titre: 'Todas tus ventas, Vinted y eBay.', sous: 'Cada venta con su artículo, su estado y su etiqueta de envío.' },
      { tab: 'garage', titre: 'Tu stock, un número por artículo.', sous: 'Cada artículo conserva su número de almacén, en cada sitio.' },
      { tab: 'annonces', titre: 'Tus anuncios en línea, cuenta por cuenta.', sous: 'Precios, artículos parados, ofertas: todo ordenado.' },
    ],
    exemple: 'Datos de ejemplo',
    carteTitre: 'En Vinted, un panel. Nada más.',
    carteSous: 'Toca el logo de VRM: ventas, anuncios, mensajes. VRM solo actúa para la cuenta abierta, 50 acciones por hora como máximo.',
    illustration: 'Página de demostración — datos inventados',
    dressing: 'Mi armario', articles: '8 artículos',
    tuileSous: 'La herramienta del revendedor.', tuileSites: 'Vinted y eBay',
  },
  it: {
    ecrans: [
      { tab: 'journee', titre: 'La tua giornata da rivenditore, a colpo d’occhio.', sous: 'Vendite, pacchi, soldi: ciò che l’estensione legge su Vinted ed eBay arriva qui.' },
      { tab: 'ventes', titre: 'Tutte le tue vendite, Vinted ed eBay.', sous: 'Ogni vendita con il suo articolo, il suo stato e la sua etichetta.' },
      { tab: 'garage', titre: 'Il tuo magazzino, un numero per articolo.', sous: 'Ogni articolo conserva il suo numero di magazzino, su ogni sito.' },
      { tab: 'annonces', titre: 'I tuoi annunci online, account per account.', sous: 'Prezzi, articoli fermi, offerte: tutto in ordine.' },
    ],
    exemple: 'Dati di esempio',
    carteTitre: 'Su Vinted, un pannello. Niente di più.',
    carteSous: 'Tocca il logo VRM: vendite, annunci, messaggi. VRM agisce solo per l’account aperto, al massimo 50 azioni all’ora.',
    illustration: 'Pagina dimostrativa — dati inventati',
    dressing: 'Il mio armadio', articles: '8 articoli',
    tuileSous: 'Lo strumento del rivenditore.', tuileSites: 'Vinted ed eBay',
  },
  de: {
    ecrans: [
      { tab: 'journee', titre: 'Dein Tag als Wiederverkäufer, auf einen Blick.', sous: 'Verkäufe, Pakete, Geld: was die Erweiterung auf Vinted und eBay liest, landet hier.' },
      { tab: 'ventes', titre: 'Alle deine Verkäufe, Vinted und eBay.', sous: 'Jeder Verkauf mit Artikel, Status und Versandetikett.' },
      { tab: 'garage', titre: 'Dein Lager, eine Nummer pro Artikel.', sous: 'Jeder Artikel behält seine Lagernummer, auf jeder Seite.' },
      { tab: 'annonces', titre: 'Deine Online-Anzeigen, Konto für Konto.', sous: 'Preise, Ladenhüter, Angebote: alles sortiert.' },
    ],
    exemple: 'Beispieldaten',
    carteTitre: 'Auf Vinted, ein Panel. Mehr nicht.',
    carteSous: 'Tippe auf das VRM-Logo: Verkäufe, Anzeigen, Nachrichten. Nur für das offene Konto, höchstens 50 Aktionen pro Stunde.',
    illustration: 'Demoseite — erfundene Daten',
    dressing: 'Mein Kleiderschrank', articles: '8 Artikel',
    tuileSous: 'Das Werkzeug für Wiederverkäufer.', tuileSites: 'Vinted und eBay',
  },
};

// ════════════════════════════════════════════════════════════════════════════
//  1. LE BUILD DES CAPTURES — la vraie app, eBay ouvert EN MÉMOIRE, des lignes eBay d'exemple INVENTÉES
// ════════════════════════════════════════════════════════════════════════════
// Les lignes eBay ajoutées au jeu d'exemple : formes des bancs (scripts/bancs/_base-quatre-sites-17dec.cjs,
// annonces-carte.cjs), titres tirés des photos libres de public/exemple/ (CREDITS.md), aucun pseudo ni montant réel.
const LIGNES_EBAY = `
function lignesEbayCaptures(now, origine) {
  const iso = (j) => new Date(now - j * 86400000).toISOString();
  const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
  const ph = (f) => (origine || '') + '/exemple/' + f + '-400.webp';
  const commande = (i, f, titre, du, jours, envoi) => ({ orderId: '27-0000' + i + '-1000' + i, creationDate: iso(jours), orderPaymentStatus: 'PAID', orderFulfillmentStatus: envoi,
    paymentSummary: { totalDueSeller: money(du) }, totalMarketplaceFee: money(Math.round(du * 13) / 100), pricingSummary: { priceSubtotal: money(du), total: money(du), deliveryCost: money(0) },
    lineItems: [{ title: titre, sku: '', legacyItemId: '990000000' + i, image: { imageUrl: ph(f) } }] });
  const orders = [
    commande(1, 'nike-air-max-90-blanche', 'Nike Air Max 90 blanche taille 43', 95, 0.25, 'NOT_STARTED'),
    commande(2, 'new-balance-574-grise', 'New Balance 574 grise taille 42', 70, 2, 'FULFILLED'),
  ];
  const items = [
    { itemId: '9900000011', sku: '', price: '89.00', title: 'Adidas Superstar blanche taille 41', photo: ph('adidas-superstar-blanche') },
    { itemId: '9900000012', sku: '', price: '110.00', title: 'Nike Zoom Vomero 5 argent taille 44', photo: ph('nike-zoom-vomero-5-argent') },
    { itemId: '9900000013', sku: '', price: '75.00', title: 'Adidas Forum Low blanche taille 40', photo: ph('adidas-forum-low-blanche') },
  ];
  return [
    { id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'exemple00000001', pseudo: 'boutique_exemple', principal: true, deconnecteLe: null }] } },
    { id: 'ebay_orders', data: { rev: 1, orders, total: orders.length, complet: true, capturedAt: iso(0.01) } },
    { id: 'ebay_listings', data: { rev: 1, items, total: items.length, complet: true, capturedAt: iso(0.01) } },
  ];
}
function __jeuCaptures(now = Date.now(), o = {}) {
  const j = __JEU__(now, o);
  const proprio = (j.lignes[0] && j.lignes[0].owner) || null;
  const plus = lignesEbayCaptures(now, (o && o.origine) || '').filter((l) => !__FERME__(l.id)).map((l) => ({ ...l, owner: proprio, updated_at: new Date(now).toISOString(), created_at: new Date(now - 30 * 86400000).toISOString() }));
  return { ...j, lignes: [...j.lignes, ...plus] };
}
`;
// Le build NORMAL (`npm run build` → dist/, ou `--dist <dossier>`) est COPIÉ dans un dossier temporaire, et la copie
// seule est retouchée : rien du dépôt ni de dist/ ne change.
//  · la règle `PLATEFORMES_POUR_TOUS` (minifiée : la liste des quatre sites suivie de `X=Object.freeze(["vinted"])`)
//    reçoit 'ebay' — partout où le build l'a recopiée (l'app, la page « Combien je déclare ? ») ;
//  · le morceau `exempleDonnees-*.js` exporte, sous le nom `jeuExemple`, le jeu d'origine PLUS les lignes eBay.
// Chaque retouche qui ne trouve pas sa forme ARRÊTE le script (jamais une capture d'un build à moitié retouché).
function retoucherDist(dist) {
  const dossier = path.join(dist, 'assets');
  let ouvertes = 0, exemple = 0;
  const REGLE = /(Object\.freeze\(\["vinted","leboncoin","vestiaire","ebay"\]\),[\w$]+=Object\.freeze\(\[)"vinted"(\]\))/g;
  const DEJA = /Object\.freeze\(\["vinted","leboncoin","vestiaire","ebay"\]\),[\w$]+=Object\.freeze\(\[[^\]]*"ebay"/;
  for (const f of fs.readdirSync(dossier).filter((x) => x.endsWith('.js'))) {
    const p = path.join(dossier, f);
    let code = fs.readFileSync(p, 'utf8'), change = false;
    if (DEJA.test(code)) ouvertes++;   // eBay déjà ouvert dans ce build : rien à retoucher
    else if (REGLE.test(code)) { REGLE.lastIndex = 0; code = code.replace(REGLE, '$1"vinted","ebay"$2'); ouvertes++; change = true; }
    REGLE.lastIndex = 0;
    if (/^exempleDonnees-.*\.js$/.test(f)) {
      const mJeu = /([\w$]+) as jeuExemple\b/.exec(code), mFerme = /([\w$]+) as ligneDUnSiteFerme\b/.exec(code);
      if (!mJeu || !mFerme) throw new Error(`captures-store : ${f} n'exporte plus jeuExemple / ligneDUnSiteFerme sous cette forme`);
      code = code.replace(mJeu[0], '__jeuCaptures as jeuExemple') + LIGNES_EBAY.split('__JEU__').join(mJeu[1]).split('__FERME__').join(mFerme[1]);
      exemple++; change = true;
    }
    if (change) fs.writeFileSync(p, code);
  }
  if (!ouvertes) throw new Error('captures-store : la règle PLATEFORMES_POUR_TOUS est introuvable dans le build (forme changée ?)');
  if (exemple !== 1) throw new Error(`captures-store : ${exemple} morceau(x) exempleDonnees-*.js trouvés, 1 attendu`);
  console.log(`  build retouché : eBay ouvert dans ${ouvertes} fichier(s), lignes eBay d’exemple ajoutées`);
}
async function fabriquerDist() {
  const source = path.resolve(arg('--dist', path.join(RACINE, 'dist')));
  if (!fs.existsSync(path.join(source, 'index.html'))) throw new Error(`${source} : index.html absent — lancer d'abord \`npm run build\` (ou --dist <dossier>)`);
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'captures-store-dist-'));
  fs.cpSync(source, dist, { recursive: true });
  retoucherDist(dist);
  return dist;
}

// ════════════════════════════════════════════════════════════════════════════
//  2. LES CAPTURES DE L'APP
// ════════════════════════════════════════════════════════════════════════════
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const servir = (DIST) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
// Le bandeau « Exemple » et le cadre hachuré servent dans l'app ; sur l'image, la légende dit « Données d'exemple ».
// (24 déc.) Le mode exemple n'a AUCUNE extension : le voyant du pied de colonne (« Extension éteinte · jamais vue ici ») et
// la bande de fraîcheur (« Extension jamais vue sur tes comptes ») parleraient de la machine du banc, pas du produit — ils
// sont retirés de l'image (jamais remplacés par un faux « connectée »).
// Le badge « Lecture seule » des tableaux dit la même chose (pas d'extension dans le mode exemple) : retiré aussi.
const CACHER = '.vrm-exemple-bandeau,.vrm-exemple-cadre,.vrm-fraicheur-hote,.n-voyant[data-voyant-forme="pied"],.vrm-agir-badge[data-agir-badge="lecture"]';
// Avant la photo d'un écran : Ventes montre TOUTES ses ventes (Vinted et eBay), pas le seul filtre « à envoyer ».
const AVANT = { ventes: '[data-colis-onglet-choix="toutes"]' };
// Et ses colonnes réduites à l'essentiel (le geste « Colonnes » de l'app) : article, site, prix, date, statut — sinon les
// titres et les statuts sont coupés à 1024 px.
const COLONNES_CACHEES = { ventes: ['achat', 'numero', 'net', 'transporteur'], annonces: ['prixMini', 'achat', 'vues'] };
// La rangée « En attente de publication » (vide dans l'exemple) laisse sa place aux annonces.
const CACHER_ECRAN = { annonces: 'section[data-ea-dossier]' };
const SANS_BANDEAU = CACHER + '{display:none!important}';

async function capturesApp(nav, externes) {
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: 'dark', bypassCSP: true });   // la feuille SANS_BANDEAU est un <style> en ligne : la CSP de l'app la refuserait
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(600000); pg.setDefaultNavigationTimeout(600000);   // une machine chargée : patience plutôt qu'un échec
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  // L'app en français (cf. TEXTES.es) ; aucun choix d'apparence posé : l'app s'ouvre dans SON apparence par défaut.
  await pg.addInitScript(() => { try { sessionStorage.setItem('vrm_mode_exemple', '1'); localStorage.setItem('vrm_langue', 'fr'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost)/i, (r) => { externes.push(r.request().url().replace(/^https?:\/\//, '').slice(0, 90)); return r.abort(); });
  const brutes = {};
  for (const e of TEXTES.fr.ecrans) {
    await pg.goto(`http://localhost:${PORT}/?tab=${e.tab}`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-exemple-bandeau]', { timeout: 600000 });
    await pg.addStyleTag({ content: SANS_BANDEAU });
    await pg.waitForTimeout(4000);
    if (AVANT[e.tab]) { await pg.locator(AVANT[e.tab]).first().click(); await pg.waitForTimeout(1500); }
    // Un écran encore en squelette (formes grises qui pulsent) ne se capture pas : on attend ses données.
    const sq = await pg.waitForFunction(() => ![...document.querySelectorAll('.vrm-sq-barre, [data-squelette], [aria-busy="true"]')].some((e) => e.getClientRects().length), null, { timeout: 60000 }).then(() => null, async () =>
      pg.evaluate(() => [...document.querySelectorAll('[data-attente]')].map((e) => `${e.getAttribute('data-attente-ecran')}:${e.getAttribute('data-attente')}:${e.getAttribute('data-attente-manque') || ''}`).join(' ')));
    if (sq !== null) throw new Error(`captures-store : ${e.tab} reste en squelette (${sq})`);
    await pg.evaluate(() => document.fonts && document.fonts.ready);
    // Rien ne dépasse à droite (un texte coupé par le bord se verrait sur l'image).
    const deborde = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (deborde > 1) console.log(`  ⚠ ${e.tab} : la page déborde de ${deborde} px à droite`);
    // Les règles de l'app vivent dans des couches CSS (@layer) : un !important en couche bat celui d'une feuille ajoutée.
    // Le style EN LIGNE !important gagne toujours : posé juste avant la photo.
    const cacher = [CACHER, ...(CACHER_ECRAN[e.tab] ? [CACHER_ECRAN[e.tab]] : []), ...(COLONNES_CACHEES[e.tab] || []).map((c) => `[data-tt-col="${c}"],[data-tt-th="${c}"]`)].join(',');
    await pg.evaluate((sel) => {
      for (const el of document.querySelectorAll(sel)) el.style.setProperty('display', 'none', 'important');
      // Le groupe « Arrive bientôt » (Leboncoin, Vestiaire) de la colonne : coupé par le fondu du bas, il est retiré de l'image.
      for (const el of document.querySelectorAll('[data-plateforme-bientot]')) { const g = el.closest('.n-laterale-groupe'); if (g) g.style.setProperty('display', 'none', 'important'); }
    }, cacher);
    await pg.waitForTimeout(300);
    if (process.env.CAPTURES_DUMP) fs.writeFileSync(path.join(os.tmpdir(), `captures-${e.tab}.html`), await pg.content());
    brutes[e.tab] = await pg.screenshot({ type: 'png', timeout: 180000 });
    console.log(`  · ${e.tab} capturé`);
  }
  if (erreurs.length) console.log('  erreurs de page (app) :', erreurs.slice(0, 5));
  await ctx.close();
  return brutes;
}

// ════════════════════════════════════════════════════════════════════════════
//  3. LE PANNEAU DE L'EXTENSION — le vrai panneau, le vrai fond, une base inventée
// ════════════════════════════════════════════════════════════════════════════
const P = require(path.join(RACINE, 'scripts', 'bancs', '_pont-panneau.cjs'));
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const PHOTOS = fs.readdirSync(path.join(RACINE, 'public', 'exemple')).filter((f) => /-400\.webp$/.test(f)).sort();
async function mondeNeutre() {
  // Le monde de _pont-panneau.cjs, avec des comptes au nom NEUTRE (aucun pseudo qui ressemble à quelqu'un).
  const T0 = Date.now();
  const base = P.baseInventee(T0);
  // Chaque article du panneau porte le titre de SA photo (public/exemple/, photos libres) : jamais « Puma bleue » sur une
  // photo de New Balance. Les vignettes sont servies par la route vinted.net de capturePanneau (p<k>.jpg = PHOTOS[k]).
  const photoDe = (i) => `https://images1.vinted.net/banc/p${i % PHOTOS.length}.jpg`;
  const habiller = (o, i, taille) => { const k = (i * 5 + 2) % PHOTOS.length; o.title = `${titrePhoto(k)} ${taille}`; o.photo = { url: photoDe(k) }; if (Array.isArray(o.photos)) o.photos = [{ url: photoDe(k) }]; if (o.brand_title !== undefined) o.brand_title = titrePhoto(k).split(' ')[0]; };
  for (const [cle, l] of Object.entries(base.lignes)) {
    const pl = l && l.payload; if (!pl) continue;
    if (/_listings$/.test(cle)) (pl.items || []).forEach((o, i) => habiller(o, i + (cle.includes('222') ? 10 : 0), o.size_title || ''));
    if (/_orders_sold$/.test(cle)) (pl.my_orders || []).forEach((o, i) => habiller(o, i + (cle.includes('222') ? 17 : 0) + 11, '42'));
    if (/_inbox$/.test(cle)) (pl.conversations || []).forEach((o, i) => { o.item_photos = [{ url: photoDe((i * 5 + 13) % PHOTOS.length) }]; });
  }
  const sv = await P.serveurVrm(base, T0);
  const f = faireFond({ src: path.join(P.EXT, 'background.js'), connecte: P.UID, lignes: base.lignes, store: { vrmSession: { access_token: 'jeton.exemple', refresh_token: 'r', user_id: 'owner-banc', email: 'toi@exemple.fr', expires_at: T0 + 365 * 864e5 }, vrmAccordJetons: { choix: 'oui', at: T0 }, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'boutique_exemple', at: T0 }, 222: { choix: 'oui', login: 'second_compte', at: T0 } } }, vrm: sv.vrm,
    vinted: () => ({ status: 404, body: {} }), onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete', active: true, windowId: 1 }],
    comptes: [{ vinted_user_id: P.UID, login: 'boutique_exemple', domain: 'www.vinted.fr' }, { vinted_user_id: '222', login: 'second_compte', domain: 'www.vinted.fr' }] });
  f.ctx.compteConnecte = async () => P.UID;
  { const sm = f.ctx.chrome.tabs.sendMessage; f.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.vrm === 'canalEtat') { if (typeof cb === 'function') cb({ canal: true }); return; } return sm(id, m, cb); }; }
  f.ctx.chrome.runtime.getManifest = () => JSON.parse(fs.readFileSync(path.join(P.EXT, 'manifest.json'), 'utf8'));
  return { f, sv, base, T0 };
}
const pageDressing = (t) => {
  const carte = (i) => `<div style="display:flex;flex-direction:column;gap:6px"><div style="aspect-ratio:4/5;border-radius:6px;background:#eef0f3 url(data:image/webp;base64,${photoExemple(i + 5).toString('base64')}) center/cover"></div><div style="height:10px;width:70%;border-radius:5px;background:#e3e6ea"></div><div style="height:10px;width:35%;border-radius:5px;background:#e3e6ea"></div></div>`;
  return `<div style="position:absolute;left:20px;top:72px;font-size:12px;color:#8a94a0">${t.illustration}</div>
  <h1 style="font:600 22px system-ui;margin:28px 0 4px">${t.dressing}</h1><div style="color:#777;font:13px system-ui;margin-bottom:18px">${t.articles}</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;max-width:900px">${Array.from({ length: 8 }, (_, i) => carte(i)).join('')}</div>`;
};
const photoExemple = (n) => fs.readFileSync(path.join(RACINE, 'public', 'exemple', PHOTOS[n % PHOTOS.length]));
// « nike-air-max-90-blanche-400.webp » ⇒ « Nike Air Max 90 » (marque et modèle ; la couleur se voit sur la photo).
const MAJ = { og: 'OG', rs: 'RS', nmd: 'NMD', r1: 'R1', ltd: 'LTD', '00s': '00s', '1906r': '1906R' };
const COULEURS = /^(blanche|noire|grise|rouge|bleue?|marine|marron|argent|rose|bordeaux|creme)$/;
const titrePhoto = (k) => PHOTOS[k].replace(/-400\.webp$/, '').split('-').filter((m) => !COULEURS.test(m)).map((m) => MAJ[m] || (m[0].toUpperCase() + m.slice(1))).join(' ');
async function capturePanneau(nav, langue) {
  const m = await mondeNeutre();
  // Rendu net : le contexte du banc est ouvert à ×2 (l'image est réduite à 1024 px de large dans la composition).
  const nav2 = { newContext: (o) => nav.newContext({ ...o, deviceScaleFactor: 2 }) };
  const t = await P.ouvrir(nav2, m, { largeur: 1280, hauteur: 800, scheme: 'dark', langue, url: 'https://www.vinted.fr/member/111', corps: pageDressing(TEXTES[langue]) });
  t.pg.setDefaultTimeout(600000);
  // Les vignettes du panneau : les photos LIBRES du mode exemple (public/exemple/, CREDITS.md). Route posée APRÈS celle
  // du banc : Playwright prend la dernière en premier (§6.6).
  await t.ctx.route(/vinted\.net\//, (r) => { const m = /\/([a-z])(\d+)\.jpg/.exec(r.request().url()) || []; const n = Number(m[2] || 0); return r.fulfill({ status: 200, contentType: 'image/webp', body: photoExemple(m[1] === 'p' ? n : n * 3 + 1) }); });
  if (!(await t.montrer())) throw new Error('panneau : le logo VRM est introuvable');
  await t.pg.waitForTimeout(2500);
  // L'onglet Ventes du panneau : ce que l'extension a lu, ligne par ligne (l'Accueil d'un compte d'exemple est presque vide).
  await t.pg.locator('#vrm-badge [data-onglet-b="ventes"]').first().click(); await t.pg.waitForTimeout(2500);
  // Les colonnes Transporteur et Date limite sont vides pour des ventes d'exemple (« — » partout) : masquées. La page
  // inventée derrière le panneau (ses vignettes dépassaient sous le cadre) est rendue invisible.
  await t.pg.evaluate(() => {
    const r = document.getElementById('vrm-badge').shadowRoot;
    // Les en-têtes n'ont pas de data-col (le rang compte) et chaque rangée porte sa grille (--g6) : on retire de la grille,
    // des en-têtes et des cellules les mêmes rangs — jamais un titre qui glisse sur la colonne voisine.
    const ligne = r.querySelector('.tr6:not(.th6r) .cels6');
    const rangs = ligne ? [...ligne.children].map((c, i) => (/^(transporteur|limite)$/.test(c.getAttribute('data-col') || '') ? i : -1)).filter((i) => i >= 0) : [];
    if (rangs.length) for (const tr of r.querySelectorAll('.tr6')) {
      const g = (tr.style.getPropertyValue('--g6') || '').trim().split(/\s+/);
      if (g.length > rangs[rangs.length - 1]) { tr.style.setProperty('--g6', g.filter((_, i) => !rangs.includes(i)).join(' ')); tr.style.setProperty('--n6', String(g.length - rangs.length)); }
      const c = tr.querySelector('.cels6'); if (c) rangs.forEach((i) => c.children[i] && c.children[i].style.setProperty('display', 'none', 'important'));
    }
    for (const el of document.querySelectorAll('body > header, body > main')) el.style.setProperty('visibility', 'hidden', 'important');
  });
  await t.pg.waitForTimeout(500);
  if (process.env.CAPTURES_DUMP) fs.writeFileSync(path.join(os.tmpdir(), 'captures-panneau.html'), await t.pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.innerHTML));
  const png = await t.pg.screenshot({ type: 'png', timeout: 180000 });
  if (t.erreurs.length) console.log('  erreurs de page (panneau) :', t.erreurs.slice(0, 5));
  await t.fermer();
  return png;
}

// ════════════════════════════════════════════════════════════════════════════
//  4. LA COMPOSITION — 1280 × 800, rien ne sort du cadre
// ════════════════════════════════════════════════════════════════════════════
let FONTE = '';
const POLICE = `InterV, Inter, -apple-system, system-ui, sans-serif`;
async function composer(nav, largeur, hauteur, corps, fichier) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  await pg.route(/^https?:\/\//i, (r) => r.abort());
  await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${FONTE}
    *{box-sizing:border-box;margin:0;padding:0} html,body{width:${largeur}px;height:${hauteur}px;overflow:hidden}
    body{font-family:${POLICE};color:${ENCRE};background:${FOND};-webkit-font-smoothing:antialiased;position:relative}
    .t{white-space:nowrap;overflow:visible}
  </style></head><body>${corps}</body></html>`);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(200);
  // Garde : aucun texte ne sort de l'image ni de sa boîte (une capture d'avant avait du texte sous le cadre).
  const hors = await pg.evaluate(({ L, H }) => [...document.querySelectorAll('[data-texte],img')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > L + 0.5 || r.bottom > H + 0.5 || (e.hasAttribute('data-texte') && e.scrollWidth > e.clientWidth + 1); }).map((e) => (e.textContent || e.tagName).slice(0, 50)), { L: largeur, H: hauteur });
  if (hors.length) throw new Error(`${fichier} : sort du cadre → ${hors.join(' | ')}`);
  fs.mkdirSync(SORTIE, { recursive: true });
  await pg.screenshot({ path: path.join(SORTIE, fichier), type: 'png', timeout: 180000 });
  await ctx.close();
  console.log('✓ ' + fichier);
}
const b64 = (png) => 'data:image/png;base64,' + png.toString('base64');
// L'écran (1280 × 800 rendu à ×2) réduit à 1024 × 640, ENTIER dans l'image : 128 px de marge en haut pour la légende,
// 32 px en bas. Une étiquette discrète « Données d'exemple » sous la légende.
const cadreEcran = (e, t) => `
  <div style="position:absolute;left:40px;right:40px;top:30px;text-align:center">
    <div data-texte class="t" style="font-size:34px;font-weight:650;letter-spacing:-0.02em;line-height:1.15">${e.titre}</div>
    <div data-texte class="t" style="margin-top:8px;font-size:18px;color:${ENCRE2}">${e.sous}</div>
  </div>
  <img src="${b64(e.png)}" style="position:absolute;left:128px;top:128px;width:1024px;height:640px;border-radius:14px;box-shadow:0 0 0 1px ${FILET},0 24px 60px rgba(0,0,0,.55)">
  <div data-texte class="t" style="position:absolute;right:132px;top:${128 + 640 + 7}px;font-size:12px;color:#71717A">${t.exemple}</div>`;
// Le panneau : même cadre que les écrans de l'app (légende en haut, image 1024 × 640 entière), le panneau en sombre.
const cadrePanneau = (t, png) => cadreEcran({ titre: t.carteTitre, sous: t.carteSous, png }, t);
const ICONE512 = path.join(RACINE, 'public', 'vrm-icon-v4-512.png');
const tuile = (t, l, h, ic, ti, st, si) => `
  <div style="width:${l}px;height:${h}px;display:flex;align-items:center;justify-content:center;gap:${Math.round(ic * 0.26)}px;background:radial-gradient(120% 90% at 30% 20%, #1D1D22 0%, ${FOND} 70%)">
    <img src="data:image/png;base64,${fs.readFileSync(ICONE512).toString('base64')}" style="width:${ic}px;height:${ic}px;border-radius:${Math.round(ic * 0.23)}px;box-shadow:0 0 0 1px ${FILET}">
    <div>
      <div data-texte class="t" style="font-size:${ti}px;font-weight:700;letter-spacing:-0.02em;line-height:1">VRM</div>
      <div data-texte class="t" style="margin-top:${Math.round(st * 0.6)}px;font-size:${st}px;line-height:1.3;color:${ENCRE}">${t.tuileSous}</div>
      <div data-texte class="t" style="margin-top:${Math.round(si * 0.3)}px;font-size:${si}px;line-height:1.3;color:${ENCRE2}">${t.tuileSites}</div>
    </div>
  </div>`;

// L'icône 128 du Store : Google conseille un contenu de 96 × 96 centré, 16 px de marge TRANSPARENTE autour.
async function verifierIcone(nav) {
  const f = path.join(SORTIE, 'icone-128.png');
  let bon = false;
  if (fs.existsSync(f)) {
    const ctx = await nav.newContext(); const pg = await ctx.newPage();
    bon = await pg.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); if (im.width !== 128 || im.height !== 128) return false;
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 128, 128).data;
      let x0 = 128, y0 = 128, x1 = -1, y1 = -1; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) if (d[(y * 128 + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      return x0 >= 16 && y0 >= 16 && x1 <= 111 && y1 <= 111 && x1 - x0 >= 90 && y1 - y0 >= 90; }, 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
    await ctx.close();
  }
  if (bon) { console.log('✓ icone-128.png : déjà 96 px centrés, marge transparente de 16 px (inchangée)'); return; }
  const ctx = await nav.newContext({ viewport: { width: 128, height: 128 } }); const pg = await ctx.newPage();
  await pg.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/png;base64,${fs.readFileSync(ICONE512).toString('base64')}" style="position:absolute;left:16px;top:16px;width:96px;height:96px;border-radius:22px"></body></html>`);
  await pg.screenshot({ path: f, omitBackground: true }); await ctx.close();
  console.log('✓ icone-128.png refaite : 96 px centrés, marge transparente de 16 px');
}

(async () => {
  const DIST = await fabriquerDist();
  const INTER = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => /^inter-latin-wght-normal.*\.woff2$/.test(f))[0];
  if (INTER) FONTE = `@font-face{font-family:InterV;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(DIST, 'assets', INTER)).toString('base64')}) format('woff2');font-weight:100 900}`;
  const srv = servir(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: CHROMIUM, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const externes = [];
  try {
    const brutes = await capturesApp(nav, externes);
    const interdits = externes.filter((u) => /supabase\.co|vrm\.center|vercel\.app/.test(u));
    if (interdits.length) { console.error('✗ le mode exemple a tenté de joindre VRM :', interdits); process.exitCode = 1; return; }
    for (const l of LANGUES) {
      const t = TEXTES[l], pre = l === 'fr' ? '' : l + '-';
      for (let i = 0; i < t.ecrans.length; i++) { const e = t.ecrans[i]; await composer(nav, 1280, 800, cadreEcran({ ...e, png: brutes[e.tab] }, t), `${pre}capture-${i + 1}-${e.tab}.png`); }
      await composer(nav, 1280, 800, cadrePanneau(t, await capturePanneau(nav, l)), `${pre}capture-5-extension.png`);
      await composer(nav, 440, 280, tuile(t, 440, 280, 112, 40, 16, 14), `${pre}tuile-440x280.png`);
      await composer(nav, 1400, 560, tuile(t, 1400, 560, 260, 92, 34, 28), `${pre}tuile-1400x560.png`);
    }
    if (LANGUES.includes('fr')) await verifierIcone(nav);
    console.log(`requêtes externes coupées : ${externes.length}`, [...new Set(externes.map((u) => u.split('/')[0]))].slice(0, 10));
  } finally { await nav.close(); srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
