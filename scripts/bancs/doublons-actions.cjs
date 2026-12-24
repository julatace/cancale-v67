// ════════════════════════════════════════════════════════════════════════════
//  BANC — SANS DOUBLONS (19 déc. 2026). Julien : « à gauche, tu peux faire créer un
//  groupe au niveau de la carte, et à droite, dans l'onglet groupe, tu peux faire créer
//  un groupe. Tu vois, c'est ce genre de choses en fait qui sont débiles. »
//
//  Sur l'app RENDUE (dist/), base INVENTÉE (le dépôt est public : `_base-messages-stock`,
//  trois comptes Vinted + Leboncoin, eBay, Vestiaire comme `clic-partout`), il ouvre chaque
//  écran (liens profonds + panneaux de Réglages) à 390 sombre et 1512 sombre, puis chaque
//  feuille qu'un bouton de l'écran ouvre, et relève dans la MÊME VUE (l'écran : `.vrm-main`
//  et l'île du haut ; une feuille : la feuille du dessus) :
//    D1 le même geste deux fois : deux commandes visibles au même NOM accessible
//       (aria-label, sinon texte ; chiffres retirés) ou à la même CIBLE (href, data-tab,
//       data-ouvrir, data-sous-ouvrir, data-action…) — volets voisins de l'ordinateur et
//       en-tête + corps compris ;
//    D2 le même chiffre deux fois : un montant / un compte rendu sous un crochet data-*
//       (ou en grand, ≥ 22 px), écrit deux fois (§7 : « le même nombre ne s'écrit jamais
//       deux fois sur un écran ») ;
//    D3 la même phrase répétée : une phrase (≥ 24 lettres) écrite sur 3 lignes ou plus
//       (§7 : elle va UNE fois, dans l'en-tête du groupe) ;
//    D4 deux systèmes de filtre : deux rangées d'onglets / de filtres (role=tablist,
//       radiogroup, `.n-segment`, `[data-filtres]`) visibles dans la même vue ;
//    D5 une carte qui répète une ligne : un texte de donnée (≥ 14 lettres : un titre
//       d'article, un nom) écrit hors liste ET dans une ligne de la liste juste dessous.
//  Ce qui se répète UNE FOIS PAR LIGNE d'une même liste (« Imprimer » sur chaque colis)
//  n'est pas un doublon : deux lignes sœurs (même parent, même forme) portent chacune le
//  leur. Le reste passe par la LISTE BLANCHE ci-dessous, chaque entrée avec sa raison.
//
//  npm run build && node scripts/bancs/doublons-actions.cjs
//  Réglages : CONFIGS (390s,1512s), ECRANS=<regex>, FEUILLES=0 (écrans seuls),
//  FEUILLES=tout (chaque commande ; défaut : les menus et filtres de l'en-tête), MAX_FEUILLES (12 par écran), SHOTS, RAPPORT, BANC_DIST. Un banc ne meurt pas, il rapporte.
//  Communauté n'est PAS jugée ici (chantier `claude/communaute-separee-19dec`), sauf
//  `AUSSI=communaute`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-doublons-actions');
fs.mkdirSync(SHOTS, { recursive: true });
const RAPPORT = process.env.RAPPORT || path.join(SHOTS, 'rapport.json');
const FILTRE = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null;
const FEUILLES = process.env.FEUILLES !== '0';
const MODE_FEUILLES = process.env.FEUILLES === 'tout' ? 'tout' : 'entete';
const MAX_FEUILLES = Number(process.env.MAX_FEUILLES) || 12;
const AUSSI = String(process.env.AUSSI || '');
const CONFIGS = String(process.env.CONFIGS || '390s,1512s').split(',').map((c) => {
  const m = /^(\d+)([sc])$/.exec(c.trim()); return m && { nom: c.trim(), W: Number(m[1]), sombre: m[2] === 's' };
}).filter(Boolean);

// ── LA LISTE BLANCHE — chaque répétition admise, et pourquoi ─────────────────
//  quoi : D1 (nom ou cible) · D2 (chiffre) · D3 (phrase) · D4 (filtres) · D5 (carte) ; motif sur la clé relevée ;
//  ecran (facultatif) : sur quels écrans seulement.
const ADMIS = [
  { quoi: 'D1', motif: /^nom:(pourquoi|why)\b/, raison: 'chaque bloc porte SON « Pourquoi ? » (§7 : une phrase visible par bloc, le reste sous « Pourquoi ? ») — ce n’est pas le même geste, chacun ouvre l’explication de son bloc' },
  { quoi: 'D1', motif: /^nom:(fermer|close|retour|back|‹|×|✕)$/, raison: 'fermer / revenir : un par couche (l’écran et la feuille posée dessus), jamais deux gestes différents' },
  { quoi: 'D1', motif: /^nom:(voir tout|tout voir|voir plus|afficher plus|voir les \S+)$/, raison: '« voir tout » au pied de CHAQUE groupe ouvre la liste de CE groupe : même mot, cibles différentes' },
  { quoi: 'D1', motif: /^nom:(copier|copy)$/, raison: 'copier : un par valeur copiée (le code, le n° de suivi…), chacun copie SA valeur' },
  { quoi: 'D2', motif: /^chiffre:0,00€$/, raison: 'deux indicateurs à zéro (CA et bénéfice d’un jour sans vente) : ce n’est pas la même information écrite deux fois' },
  { quoi: 'D1', motif: /^nom:creer facture ~ creer facture recue$/, raison: '« Créer une facture » (de vente, à l’acheteur) et « Ajouter une facture reçue » (d’achat, d’un fournisseur) : deux objets différents, pas le même geste' },
  { quoi: 'D5', motif: /^texte:Rouvre cet écran dans un instant\.$/, raison: 'deux lectures DIFFÉRENTES en panne (partenaires, parrainage) : chacune dit SA panne sous SON titre, jamais une phrase recopiée' },
  { quoi: 'D1', motif: /^nom:notification$/, raison: 'la cloche de la barre (le centre des notifications reçues) et la catégorie « Notifications » des Réglages (ce qu’on reçoit) : deux écrans différents sous le même mot' },
  { quoi: 'D1', motif: /^nom:(modifier|changer)$/, raison: '« Modifier » au bout de chaque réglage modifie CE réglage (rangées d’un formulaire)' },
];
// D3 ne juge que les phrases de L'APP (le dictionnaire français, `src/i18n/langues/fr/*.js`, « {n} » = n'importe quoi) :
// un message d'acheteur, un titre d'annonce répétés par la base inventée sont des données, pas une explication redite.
const PHRASES_APP = (() => {
  const exactes = new Set(), motifs = [];
  const dossier = path.join(__dirname, '..', '..', 'src', 'i18n', 'langues', 'fr');
  for (const f of fs.readdirSync(dossier).filter((x) => /\.js$/.test(x))) {
    const re = /^\s*"[^"]+":\s*"((?:[^"\\]|\\.)*)",?\s*$/gm; const t = fs.readFileSync(path.join(dossier, f), 'utf8'); let m;
    while ((m = re.exec(t))) {
      let v; try { v = JSON.parse('"' + m[1] + '"'); } catch (_) { continue; }
      v = v.replace(/\s+/g, ' ').trim(); if (v.length < 14) continue;
      if (/\{[^}]+\}/.test(v)) { if ((v.replace(/\{[^}]+\}/g, '').match(/\p{L}/gu) || []).length < 12) continue; try { motifs.push(new RegExp('^' + v.split(/\{[^}]+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.{0,40}') + '$')); } catch (_) {} } else exactes.add(v);
    }
  }
  return { exactes, motifs };
})();
const phraseDeLApp = (t) => PHRASES_APP.exactes.has(t) || PHRASES_APP.motifs.some((r) => r.test(t));
const admis = (quoi, cle, ecran) => ADMIS.find((a) => a.quoi === quoi && a.motif.test(cle) && (!a.ecran || a.ecran.test(ecran)));

// ── La base : inventée, au volume (la même que clic-partout) ─────────────────
const ilYaH = (h) => new Date(Date.now() - h * 3600000).toISOString();
let MEMO = null;
function base() {
  if (MEMO) return MEMO;
  const b = B.baseVolume();
  const m = b.main[0].data;
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: ilYaH(48) };
  const LBC = 'lbc-account:91000001';
  b.rows.push(
    { id: 'lbc_accounts', data: { accounts: { [LBC]: { id: LBC, name: 'atelier_lbc_demo', type: 'particulier', seenAt: ilYaH(0.2), sessionAt: ilYaH(0.2), source: 'session:messagerie' } } } },
    { id: 'lbc_listings', data: { items: { 4100000001: { id: '4100000001', subject: 'Asics Gel-Lyte III gris taille 42', price: 60, ref: '1205', customRef: 'VRM-1205', account: LBC, accountName: 'atelier_lbc_demo', platform: 'leboncoin', status: 'active', seenAt: ilYaH(0.1), images: [], stats: { favoris: 3, at: ilYaH(1) } } }, lectures: { [LBC]: { at: ilYaH(0.1), total: 1, n: 1 } } } },
    { id: 'lbc_ventes', data: { ventes: {
      'lbc-tx-1': { txId: 'lbc-tx-1', itemId: 900001, isSeller: true, title: 'Nike Air Max 90 blanche taille 42', price: 7000, dateVente: ilYaH(30), stepStatus: 'done', at: ilYaH(2) },
      'lbc-tx-2': { txId: 'lbc-tx-2', itemId: 900002, isSeller: true, title: 'Asics Gel-1130 blanc taille 40', price: 5500, dateVente: ilYaH(90), at: ilYaH(2), stepLabel: 'Paiement en attente' } } } },
    { id: 'ebay_comptes', data: { comptes: [{ cle: '', pseudo: 'boutique_ebay_demo', principal: true }] } },
    { id: 'ebay_listings', data: { capturedAt: Date.now(), items: [{ itemId: '5550001', sku: 'VRM-1209', price: '69.00', currency: 'EUR', title: 'Nike Dunk Low Panda taille 42', depuis: ilYaH(240) }] } },
    { id: 'ebay_orders', data: { capturedAt: ilYaH(0.5), orders: [{ orderId: '11-0001', creationDate: ilYaH(70), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', pricingSummary: { priceSubtotal: { value: '80.00', currency: 'EUR' }, total: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.40', currency: 'EUR' }, totalDueSeller: { value: '80.00', currency: 'EUR' }, lineItems: [{ title: 'Converse Chuck 70 blanc taille 41', sku: 'VRM-1212', legacyItemId: '1234567', quantity: 1 }] }] } },
    { id: 'vc_session', data: { id: 'compteVc', at: ilYaH(0.3), source: 'users/me', comptes: { compteVc: ilYaH(0.3) } } },
    { id: 'vc_listings', data: { capturedAt: ilYaH(0.3), complet: true, total: 1, liens: { 71000009: '1212' }, items: { 71000009: { titre: 'Nike Dunk Low Panda Vestiaire', prix: { valeur: 90, devise: 'EUR', cle: 'price' }, statut: 'ON_SALE', compte: 'compteVc', vuAt: ilYaH(0.3), photo: '', favoris: 4, ref: '' } } } },
    { id: 'vc_ventes', data: { ventes: { 'vc-1': { ref: '80', etat: 'Expédiée', date: ilYaH(120), montant: { valeur: 120, devise: 'EUR', cle: 'price' } } }, lectures: {} } },
  );
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  if (ext) { ext.data.ver = ext.data.code = process.env.EXT_VER || '5.709.0'; }
  return (MEMO = b);
}

// Rien ne sort de la page (comme clic-partout) : fenêtres, impression, presse-papier, fichiers.
const INIT = () => {
  window.__banc = { ouverts: 0 };
  window.open = () => { window.__banc.ouverts++; return { closed: false, close() {}, focus() {}, location: { href: '' }, document: { write() {}, close() {} } }; };
  window.print = () => {};
  try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {}, write: async () => {}, readText: async () => '' }, configurable: true }); } catch (_) {}
  try { navigator.share = async () => {}; } catch (_) {}
  const clic = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download') || /^blob:|^data:/.test(this.href)) return; return clic.call(this); };
  HTMLInputElement.prototype.showPicker = function () {};
  const clicIn = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { if (this.type === 'file') return; return clicIn.call(this); };
};

async function ouvrir(nav, cfg, url) {
  const o = await P.ouvrir(nav, { W: cfg.W, sombre: cfg.sombre, b: base(), url: '/manifest.webmanifest', api: B.apiVolume });
  o.pg.on('dialog', (d) => { d.dismiss().catch(() => {}); });
  o.ctx.on('page', (p) => { p.close().catch(() => {}); });
  await o.pg.addInitScript(INIT);
  await o.pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await o.pg.waitForFunction(() => ![...document.querySelectorAll('[class*=squelette], [class*=skeleton], [data-squelette], .vrm-main [aria-busy=true]')].some((e) => e.getClientRects().length), null, { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(500);
  return o;
}

// Les écrans (les liens profonds de clic-partout, Communauté écartée : un autre chantier la refait).
const SEMIS = [
  ['journee', '/?tab=journee'], ['menu', '/?tab=menu'],
  ...['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ['annonces.' + s, '/?tab=annonces&site=' + s]),
  ['republier', '/?tab=republier'],
  ...['toutes', 'vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ['ventes.' + s, '/?tab=ventes&site=' + s]),
  ['ventes.ebay.agent', '/?tab=plat_ebay&section=agent'], ['ventes.ebay.offres', '/?tab=plat_ebay&section=offres'], ['ebay.promo', '/?tab=plat_ebay&section=promo'],
  ...['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ['messages.' + s, '/?tab=messages&site=' + s]),
  ['favoris', '/?tab=messages&site=vinted&vue=favoris'],
  ...['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ['achats.' + s, '/?tab=achats&site=' + s]),
  ['colis', '/?tab=cat_bord'], ['colis.envoyer', '/?tab=cat_bord&onglet=envoyer'], ['colis.retirer', '/?tab=cat_bord&onglet=retirer'], ['colis.leboncoin', '/?tab=plat_leboncoin&section=colis'],
  ['stock', '/?tab=garage'], ['argent', '/?tab=dashboard'], ['argent.prix', '/?tab=dashboard&section=prix'],
  ['compta', '/?tab=compta'], ['compta.factures', '/?tab=compta&section=factures'],
  ...(/communaute/.test(AUSSI) ? [['communaute', '/?tab=communaute']] : []),
  ['comptes-lies', '/?tab=vintedaccounts'], ['achats-masques', '/?tab=masques'], ['organisation', '/?tab=organisation'],
  ['emails', '/?tab=emails'], ['semaine', '/?tab=semaine'], ['automatisations', '/?tab=automatisations'], ['messites', '/?tab=messites'],
  ['premierspas', '/?tab=premierspas'], ['parrainage', '/?tab=parrainage'], ['extension', '/?tab=extension'], ['connexions', '/?tab=connexions'],
  ['serveur', '/?tab=serveur'], ['adistance', '/?tab=adistance'], ['espace_ebay', '/?tab=espace_ebay' /* (24 déc.) ce lien mène désormais à l'onglet d'entrée de l'espace eBay (la page eBay intermédiaire est retirée) : jugé là où il mène */], ['stockvinted', '/?tab=stockvinted'],
  ['plat_vinted', '/?tab=plat_vinted'], ['plat_vestiaire', '/?tab=plat_vestiaire'], ['plat_leboncoin', '/?tab=plat_leboncoin'], ['plat_ebay', '/?tab=plat_ebay'],
  ['litiges', '/?tab=litiges'], ['trancher', '/?tab=trancher'], ['settings', '/?tab=settings'],
];
const NE_PAS_TOUCHER = /^retour|^back\b|d[ée]connect|sign out|log out|supprim|delete|effacer|vider|republi|accept|refus|retirer|envoyer|publier|payer|s'abonner|annuler la vente|mettre en pause|valider|enregistrer|imprimer/i;

// ── LA MESURE, DANS la page ───────────────────────────────────────────────────
//  `couche` : 'ecran' (`.vrm-main` + l'île du haut, feuilles exclues) ou 'feuille' (la feuille du dessus seulement).
function mesurer({ couche, marquer, derriere = null, gestesDerriere = null, ouvreur = '' }) {
  const FILTRES = '[role=tablist], [role=radiogroup], .n-segment, [class*=segment], [data-filtres], [class*=filtres], [class*=puces], [class*=chips]';
  const vis = (el) => {
    if (!el.isConnected || el.closest('[inert],[hidden],.vrm-sr-only,.sr-only,.n-lu-seul,[class*=lu-seul],[class*=sr-only],[aria-hidden="true"]')) return false;
    // ce qui n'est lu qu'au lecteur d'écran (rogné par clip / clip-path) ne se voit pas : pas un doublon visible
    for (let a = el, i = 0; a && a !== document.body && i < 8; a = a.parentElement, i++) { const cs = getComputedStyle(a); if ((cs.clip && cs.clip !== 'auto' && /rect\(0/.test(cs.clip)) || /inset\(50%|inset\(100%/.test(cs.clipPath)) return false; }
    const det = el.closest('details'); if (det && !det.open && !(el.matches('summary') && el.parentElement === det) && !el.closest('summary')) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2;
  };
  const FEUILLE = '[role=dialog],[aria-modal=true],.vrm-sheet,dialog[open]';
  let racines;
  if (couche === 'feuille') { const fs = [...document.querySelectorAll(FEUILLE)].filter(vis); racines = fs.length ? [fs[fs.length - 1]] : []; }
  else racines = [...document.querySelectorAll('.vrm-main, .vrm-barre-haut-droite, .vrm-tete, [data-ile-haut]')].filter((r) => !r.closest(FEUILLE) && !r.parentElement.closest('.vrm-main'));
  const dans = (el) => racines.some((r) => r.contains(el)) && (couche === 'feuille' || !el.closest(FEUILLE)) && !el.closest('.vrm-mobile-nav, .vrm-toasts, [role=status], [aria-live]');
  // La ligne d'une liste : l'élément de liste le plus proche ; deux lignes SŒURS (même parent) ou de même forme sont « une par ligne ».
  const LIGNE = 'li, tr, [role=row], [role=listitem], [role=option], [data-rangee], [data-ligne], [data-tx], [data-item], .n-rangee, [class*=rangee], [class*=-row], article';
  const formeDe = (l) => l ? l.tagName + '.' + String(l.className && l.className.baseVal == null ? l.className : '').split(/\s+/).filter((c) => c && !/actif|active|ouvert|sel|on$|courant|choisi/i.test(c)).sort().join('.') : '';
  // La ligne d'une liste : l'élément de liste le plus proche, sinon le premier ancêtre (lui compris) qui a au moins
  // deux SŒURS de même forme (une liste de trois éléments ou plus) — deux volets côte à côte ne sont pas une liste.
  const ligneDe = (el) => {
    let l = el.closest(LIGNE);
    if (l) { while (l.parentElement) { const soeurs = [...l.parentElement.children].filter((c) => c.tagName === l.tagName).length; if (soeurs >= 2) return l; const plus = l.parentElement.closest(LIGNE); if (!plus) return l; l = plus; } return l; }
    for (let a = el, i = 0; a && a.parentElement && i < 7; a = a.parentElement, i++) {
      if (a.matches('.vrm-main, [role=dialog], body')) break;
      const f = formeDe(a); const memes = [...a.parentElement.children].filter((c) => formeDe(c) === f).length;
      // une LIGNE (≤ 120 px de haut), pas une carte : trois cartes empilées ne font pas une liste (l'en-tête d'une carte qui
      // redit sa première ligne doit se voir)
      // (un bloc titré — une <section>, un groupe avec son <h3> — n'est pas une ligne non plus)
      if (memes >= 3 && a.getBoundingClientRect().height <= 120 && a.tagName !== 'SECTION' && !a.querySelector('h1,h2,h3,h4,[role=heading]')) return a;
    }
    return null;
  };
  // Un ARTICLE d'une liste de cartes (une fiche par annonce, plus haute qu'une ligne) : ses gestes et ses chiffres sont les siens.
  const itemDe = (el) => { for (let a = el, i = 0; a && a.parentElement && i < 9; a = a.parentElement, i++) { if (a.matches('.vrm-main, [role=dialog], body')) break; const f = formeDe(a); if ([...a.parentElement.children].filter((c) => formeDe(c) === f).length >= 3 && a.tagName !== 'SECTION' && !a.querySelector('h1,h2,[role=heading]')) return a; } return null; };
  // L'ARTICLE qui porte un texte : le plus proche bloc (≤ 420 px) qui montre UN N° de rangement. Deux occurrences dans deux
  // articles de N° différents (deux annonces au même prix, deux titres inventés pareils) ne sont pas une information redite.
  const NUM_SEL = '[class*=n-num], .sb-plaque, [class*=plaque], [data-num], [data-numero]';
  const articleDe = (el) => { for (let a = el.parentElement, i = 0; a && i < 8; a = a.parentElement, i++) { if (a.matches('.vrm-main, [role=dialog], body')) break; const ns = a.querySelectorAll(NUM_SEL); if (ns.length === 1 && a.getBoundingClientRect().height <= 420) return (ns[0].innerText || ns[0].getAttribute('data-num') || '').trim() || null; if (ns.length > 1) break; } return null; };
  const articlesDistincts = (els) => { const n = els.map(articleDe); return n.every(Boolean) && new Set(n).size === n.length; };
  const parLigne = (els, de = ligneDe) => { const ls = els.map(de); if (ls.some((l) => !l)) return false; if (new Set(ls).size < ls.length) return false; const parents = new Set(ls.map((l) => l.parentElement)); const formes = new Set(ls.map(formeDe)); return parents.size === 1 || formes.size === 1; };
  const nomAcc = (el) => {
    let t = el.getAttribute('aria-label') || '';
    if (!t && el.getAttribute('aria-labelledby')) t = el.getAttribute('aria-labelledby').split(/\s+/).map((i) => (document.getElementById(i) || {}).innerText || '').join(' ');
    if (!t) t = (el.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean)[0] || '';
    if (!t) t = el.getAttribute('title') || '';
    return t;
  };
  const VIDES = new Set(['le', 'la', 'les', 'l', 'de', 'des', 'du', 'd', 'un', 'une', 'mes', 'mon', 'ma', 'tes', 'ton', 'ta', 'ses', 'son', 'sa', 'ce', 'cet', 'cette', 'ces', 'a', 'au', 'aux', 'en', 'et', 'pour', 'tout', 'tous', 'toutes', 'the', 'my', 'your', 'all', 'n', 'no']);
  // Le même verbe sous deux mots : « Créer un meuble » et « Ajouter un meuble », « Nouvel article » et « Créer un article ».
  const SYNONYMES = { ajouter: 'creer', nouvel: 'creer', nouveau: 'creer', nouvelle: 'creer', cree: 'creer', new: 'creer', add: 'creer', create: 'creer', chercher: 'rechercher', search: 'rechercher', imprime: 'imprimer', print: 'imprimer', parametre: 'reglage', settings: 'reglage' };
  const normNom = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0-9]+([.,][0-9]+)?\s*(€|%)?/g, ' ').replace(/[«»"“”'’()[\]:;,.!?·•…+\-–—/]+/g, ' ').split(/\s+/).filter((m) => m && !VIDES.has(m)).map((m) => m.length > 3 ? m.replace(/(s|x)$/, '') : m).map((m) => SYNONYMES[m] || m).join(' ').trim();
  const etiq = (el) => { const r = el.getBoundingClientRect(); return { t: (nomAcc(el) || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60), x: Math.round(r.left), y: Math.round(r.top + scrollY), dans: (el.closest('[data-ecran],[data-volet],section,[class*=volet],[class*=carte],[class*=groupe]') || {}).className ? String(el.closest('[data-ecran],[data-volet],section,[class*=volet],[class*=carte],[class*=groupe]').className).split(/\s+/).slice(0, 2).join('.') : '' }; };
  const out = { D1: [], D2: [], D3: [], D4: [], D5: [] };
  let marque = 0;
  const signaler = (code, cle, els, texte = '') => { const m = marquer ? ++marque : 0; if (m) for (const e of els) { e.style.outline = '3px solid #ff2d55'; e.style.outlineOffset = '2px'; e.setAttribute('data-banc-doublon', code + '-' + m); } out[code].push({ cle, texte, n: els.length, ou: els.slice(0, 4).map(etiq) }); };

  // D1 — les commandes : même nom, même cible.
  const SEL = 'button, a[href], [role=button], [role=tab], [role=menuitem], [role=switch], [role=link], summary';
  const cmds = [...new Set(racines.flatMap((r) => [...r.querySelectorAll(SEL)]))].filter((e) => dans(e) && vis(e) && !(e.parentElement && e.parentElement.closest(SEL)));
  const parNom = new Map(), parCible = new Map(), valeursCible = new Map();
  const CIBLES = /^data-(tab|ouvrir|sous-ouvrir|action|cible|aller|geste|vers|feuille|panneau|ecran-cible|onglet-cible)$/;
  for (const c of cmds) {
    // L'en-tête d'une colonne TRIE (« Statut », « Date ») : ce n'est pas le filtre du même nom.
    if (c.closest('th, [role=columnheader], thead, [class*=entete-col], [class*=colonnes-tete], [class*=-tete-colonnes]')) continue;
    // Une option d'une rangée de filtres (« Achats | Ventes ») se juge en D4, pas comme un geste.
    if (c.closest(FILTRES) || /^(tab|radio|option)$/.test(c.getAttribute('role') || '')) continue;
    const n = normNom(nomAcc(c));
    if (n && n.length >= 2 && c.getAttribute('role') !== 'tab') { const k = 'nom:' + n; parNom.set(k, (parNom.get(k) || []).concat(c)); }
    const cibles = [];
    if (c.tagName === 'A' && c.getAttribute('href') && !/^#?$/.test(c.getAttribute('href'))) cibles.push('href=' + c.getAttribute('href').replace(/[?&](from|src|ref)=[^&]*/g, ''));
    // Les crochets de la commande ET de son enveloppe (une rangée native porte ses `attrs` sur le <div> autour du bouton),
    // quand l'enveloppe ne contient que cette commande.
    const porteurs = [c]; const env = c.parentElement; if (env && env.querySelectorAll(SEL).length === 1 && !env.matches('.vrm-main, [role=dialog]')) porteurs.push(env);
    for (const e of porteurs) for (const a of e.attributes) if (CIBLES.test(a.name) && a.value) cibles.push(a.name + '=' + a.value);
    // `data-<chose>-ouvrir="<d'où>"` : le crochet nomme ce qui s'ouvre, la valeur dit seulement D'OÙ — deux origines, un geste.
    for (const e of porteurs) for (const a of e.attributes) if (/^data-[a-z0-9-]+-ouvrir$/.test(a.name) && a.name !== 'data-sous-ouvrir') { cibles.push(a.name); (valeursCible.get('cible:' + a.name) || valeursCible.set('cible:' + a.name, []).get('cible:' + a.name)).push(a.value); }
    for (const k of new Set(cibles)) parCible.set('cible:' + k, (parCible.get('cible:' + k) || []).concat(c));
  }
  // Le même geste sous deux libellés : « Imprimer » et « Imprimer 6 bordereaux », « Créer un groupe » et « Créer » —
  // même verbe en tête, les mots de l'un tous dans l'autre (un verbe trop vague, « voir », « ouvrir », ne suffit pas).
  const VAGUES = /^(voir|ouvrir|plus|modifier|changer|choisir|afficher|retour|fermer|pourquoi|ok|oui|non|annuler|aide|menu|filtrer|trier|suivant|precedent)$/;
  // Le mot de tête doit être un VERBE (« Argent » et « Argent à venir » sont deux choses, « Relier » et « 120 à relier » un geste).
  const VERBE = /(er|ir|re|oir)$/;
  const cles = [...parNom.keys()];
  for (let i = 0; i < cles.length; i++) for (let j = 0; j < cles.length; j++) {
    if (i === j) continue;
    const a = cles[i].slice(4).split(' '), b = cles[j].slice(4).split(' ');
    if (!parNom.has(cles[i]) || !parNom.has(cles[j]) || a.length > b.length || b.length > 4 || a[0] !== b[0] || VAGUES.test(a[0]) || !VERBE.test(a[0])) continue;
    if (a.every((m) => b.includes(m))) { const k = 'nom:' + a.join(' ') + ' ~ ' + b.join(' '); parNom.set(k, [...parNom.get(cles[i]), ...parNom.get(cles[j])]); }
  }
  const dejaVus = new Set();
  const uneParLigne = new Set(); for (const [, els] of parNom) if (els.length >= 2 && parLigne(els)) for (const e of els) uneParLigne.add(e);
  for (const m of [parNom, parCible]) for (const [k0, els0] of m) {
    const k = k0; let els = / ~ /.test(k) ? els0.filter((e) => !uneParLigne.has(e) && !ligneDe(e)) : els0;
    // Le geste de CHAQUE article (un par carte) et le même verbe pour TOUS en tête (« + Publier sur Leboncoin ») : deux portées,
    // pas un doublon — on retire ceux des articles et on juge le reste.
    { const enArt = els.filter((e) => ligneDe(e) || itemDe(e)); if (enArt.length >= 2 && enArt.length < els.length && (parLigne(enArt) || parLigne(enArt, itemDe))) els = els.filter((e) => !enArt.includes(e)); }
    if (els.length < 2 || parLigne(els) || parLigne(els, itemDe) || els.every((e) => ligneDe(e))) continue;   // tous dans des lignes : un geste par article
    // Trois entrées ou plus du même crochet, chacune vers SA valeur (« data-categorie-ouvrir » = Plateformes, Extension…) : un
    // sommaire de destinations, pas un geste redit (deux origines d'UN geste, c'est deux entrées).
    const vals = valeursCible.get(k); if (vals && els.length >= 3 && new Set(vals).size === vals.length) continue;
    const id = els.map((e) => cmds.indexOf(e)).sort().join(','); if (dejaVus.has(id)) continue; dejaVus.add(id);
    signaler('D1', k, els);
  }

  // Les textes visibles de la vue (un nœud = son parent).
  const textes = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let nd; while ((nd = w.nextNode())) { const el = nd.parentElement; const t = nd.textContent.replace(/\s+/g, ' ').trim(); if (!t || !el || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TEXTAREA)$/.test(el.tagName)) continue; if (!dans(el) || !vis(el)) continue; textes.push([t, el]); }

  // D2 — les chiffres : chaque nombre écrit dans un texte court (un compte, un montant, un badge, un grand chiffre),
  // boutons compris (« Imprimer 6 bordereaux » et la pastille « 6 » disent la même chose deux fois). Pas un chiffre :
  // un N° de rangement (une identité), une heure, une date, une durée (« 7 j », « il y a 4 h »), une taille (« · 42 »).
  const chiffres = new Map();
  const PAS_UN_CHIFFRE = 'input,select,textarea,[contenteditable],time,svg,[class*=heure],[class*=date],[class*=n-num],[class*=numero],[data-num],[data-numero],.sb-plaque,[class*=plaque],[class*=axe],[class*=graph] text,[class*=courbe] text';
  const TOKEN = /(^|[^\d,.\wN°#])([−+-]?\d{1,3}(?:[   .]\d{3})*(?:,\d{1,2})?)(\s?(?:€|%|k€))?(?=$|[^\d\w,.])/g;
  for (const [t, el] of textes) {
    if (t.length > 40 || el.closest(PAS_UN_CHIFFRE)) continue;
    let m; TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(t))) {
      const avant = t.slice(0, m.index + m[1].length), apres = t.slice(m.index + m[0].length);
      if (/(N°|n°|#|taille|T\.?|·)\s*$/i.test(avant) && !m[3]) continue;
      if (/^\s?(derni|prochain|j|h|min|s|jours?|heures?|semaines?|mois|ans?|px|Mo|Ko|janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc|décembre|novembre|octobre|[:h]\d)/i.test(apres) && !m[3]) continue;
      if (/(janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc|lun|mar|mer|jeu|ven|sam|dim)[a-zé.]*\s*$/i.test(avant)) continue;
      const v = m[2].replace(/[   .]/g, '').replace(/^\+/, '').replace('−', '-'); const n = Math.abs(parseFloat(v.replace(',', '.')));
      if (!m[3] && n < 2) continue;   // 0 et 1 : « aucun », « un seul » — pas un compte qui se répète
      const k = 'chiffre:' + v + (m[3] ? m[3].trim() : '');
      // La NOTION du nombre : le nom de la commande qui le porte, sinon les mots de son bloc.
      const porteur = el.closest(SEL); const bloc = porteur || el.parentElement.closest('div,li,section,p') || el;
      const mots = new Set(normNom(porteur ? nomAcc(porteur) : (bloc.innerText || '').slice(0, 80)).split(' ').filter((x) => x.length >= 4));
      chiffres.set(k, (chiffres.get(k) || []).concat({ el, mots, petit: !m[3] && n < 100 }));
    }
  }
  for (const [k, occ0] of chiffres) {
    const occ = occ0.filter((o, i) => occ0.findIndex((x) => x.el === o.el) === i);
    if (occ.length < 2) continue;
    // Tous dans des lignes de liste : des articles différents au même prix, pas un chiffre redit.
    if (occ.every((o) => ligneDe(o.el)) || parLigne(occ.map((o) => o.el)) || parLigne(occ.map((o) => o.el), itemDe) || articlesDistincts(occ.map((o) => o.el))) continue;
    // Un petit compte (< 100) ne se juge que s'il parle de la même chose (un mot commun) : « Vinted 30 » et « Annulées 30 » non.
    // Deux options d'une MÊME rangée de filtres (« En cours 120 », « Finalisés 120 ») comptent deux choses différentes : une seule compte.
    let garde = occ.filter((o, i) => { const g = o.el.closest(FILTRES); return !g || occ.findIndex((x) => x.el.closest(FILTRES) === g) === i; });
    if (garde.length < 2) continue;
    if (occ[0].petit) { const g0 = garde; garde = g0.filter((o) => g0.some((x) => x !== o && [...o.mots].some((w) => x.mots.has(w)))); }
    if (garde.length >= 2) signaler('D2', k, garde.map((o) => o.el));
  }

  // D3 — la même phrase sur 3 lignes ou plus ; D5 — un texte de donnée hors liste ET dans une ligne.
  const phrases = new Map();
  for (const [t, el] of textes) {
    { const c = el.closest(SEL); if (c && c.getBoundingClientRect().height <= 60) continue; }   // le libellé d’un bouton (D1) ; une carte entière qui se touche reste lue
    const k = t.replace(/\s+/g, ' ').trim(); if (k.length < 4) continue;
    phrases.set(k, (phrases.get(k) || []).concat(el));
  }
  for (const [k, els0] of phrases) {
    const els = [...new Set(els0)]; if (els.length < 2) continue;
    const lignes = els.map(ligneDe);
    const lettres = k.replace(/[^a-zà-ÿ]/gi, '').length;
    if (els.length >= 3 && lettres >= 24 && / /.test(k) && /[a-zà-ÿ]{3,} [a-zà-ÿ]{2,} [a-zà-ÿ]{2,}/i.test(k) && !/\d/.test(k)) { signaler('D3', 'phrase:' + k.slice(0, 80), els, k); continue; }
    if (articlesDistincts(els)) continue;   // le même titre ou prix sur deux articles de N° différents : deux articles, pas une carte redite
    const hors = els.filter((e, i) => !lignes[i]); const enLigne = els.filter((e, i) => lignes[i]);
    const enGrand = hors.some((e) => parseFloat(getComputedStyle(e).fontSize) >= 22);
    if (hors.length && enLigne.length && (lettres >= 12 || (enGrand && lettres >= 4))) signaler('D5', 'texte:' + k.slice(0, 80), els);
    else if (hors.length >= 2 && lettres >= 18) signaler('D5', 'texte:' + k.slice(0, 80), hors);
  }

  // D4 — deux systèmes de filtre : deux rangées d'options visibles dans la vue qui proposent la MÊME option
  // (« 7 j | 30 j | Mois » et « Jour | Mois » : deux façons de choisir la période ; « Vinted » en puce et en onglet),
  // et (jugé sur la feuille) une feuille de filtres qui redit les puces déjà posées sur l'écran derrière elle.
  const groupes = [...new Set(racines.flatMap((r) => [...r.querySelectorAll(FILTRES)]))].filter((g) => dans(g) && vis(g) && !g.parentElement.closest(FILTRES) && g.querySelectorAll('button,[role=tab],[role=radio],a,input').length >= 2);
  const optionsDe = (g) => [...g.querySelectorAll('button,[role=tab],[role=radio],[role=option],a,label')].filter(vis).map((b) => normNom(nomAcc(b) || b.innerText || '')).filter((x) => x && !/^(tou|toute|all|tout|aucun|autre)$/.test(x));
  const opts = groupes.map((g) => new Set(optionsDe(g)));
  for (let i = 0; i < groupes.length; i++) for (let j = i + 1; j < groupes.length; j++) {
    const communs = [...opts[i]].filter((x) => opts[j].has(x));
    if (communs.length) signaler('D4', 'filtres:' + communs.slice(0, 3).join('|'), [groupes[i], groupes[j]]);
  }
  if (couche === 'feuille' && derriere && derriere.length) {
    const ici = new Set(groupes.flatMap(optionsDe)); const communs = derriere.filter((x) => ici.has(x));
    if (communs.length >= 2) signaler('D4', 'filtres-feuille:' + communs.slice(0, 4).join('|'), groupes);
  }

  // D1 (feuille) — le menu « ⋯ » / une feuille qui redit un geste déjà visible sur l'écran derrière elle (en-tête ET corps).
  if (couche === 'feuille' && gestesDerriere && gestesDerriere.length) {
    const sauf = normNom(ouvreur || '');
    for (const c of cmds) {
      const n = normNom(nomAcc(c)); if (!n || n === sauf || VAGUES.test(n.split(' ')[0])) continue;
      const a = n.split(' ');
      const meme = gestesDerriere.find((g) => { const b = g.split(' '); if (g === n) return true; if (a[0] !== b[0] || Math.max(a.length, b.length) > 4) return false; const [p, q] = a.length <= b.length ? [a, b] : [b, a]; return p.every((m) => q.includes(m)); });
      if (meme && meme !== sauf) signaler('D1', 'feuille+ecran:' + n + (meme !== n ? ' ~ ' + meme : ''), [c]);
    }
  }
  const gestes = couche === 'ecran' ? [...new Set(cmds.filter((c) => !ligneDe(c)).map((c) => normNom(nomAcc(c))).filter((n) => n && n.length >= 3))] : [];
  return { ...out, nCmds: cmds.length, nFeuille: racines.length, options: couche === 'ecran' ? [...new Set(groupes.flatMap(optionsDe))] : [], gestes };
}

// Les commandes de l'écran qui peuvent ouvrir une feuille (on ne touche ni les gestes, ni les liens sortants).
function candidats() {
  const SEL = 'button, [role=button], summary';
  const r = [...document.querySelectorAll('.vrm-main ' + SEL.split(', ').join(', .vrm-main '))];
  const out = []; const vus = new Set();
  for (const e of r) {
    if (e.closest('[role=dialog],[aria-modal=true],.vrm-sheet,[inert],[hidden]') || e.disabled || e.getAttribute('aria-disabled') === 'true') continue;
    if (!e.getClientRects().length) continue;
    const t = (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50);
    if (!t) continue;
    const k = t.replace(/\d+/g, '#'); if (vus.has(k)) continue; vus.add(k);
    out.push(t);
  }
  return out;
}

const trouves = []; const vus = new Set(); const admisVus = new Map(); const FEUILLES_VUES = new Set();
const shot = async (pg, nom) => { const f = path.join(SHOTS, nom.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 110) + '.jpg'); await pg.screenshot({ path: f, type: 'jpeg', quality: 55, fullPage: true }).catch(() => {}); return f; };
async function juger(pg, cfg, ecran, couche, quoi, derriere = null, gestesDerriere = null, ouvreur = '') {
  const r = await pg.evaluate(mesurer, { couche, marquer: true, derriere, gestesDerriere, ouvreur }).catch((e) => ({ erreur: String(e.message || e) }));
  if (r.erreur) { trouves.push({ code: 'D0', cfg: cfg.nom, ecran, quoi, cle: 'mesure', detail: r.erreur }); return; }
  let neuf = 0;
  for (const code of ['D1', 'D2', 'D3', 'D4', 'D5']) for (const d of r[code]) {
    if (code === 'D3' && !phraseDeLApp(d.texte || '')) continue;   // une donnée répétée (message, titre), pas une phrase de l'app
    const a = admis(code, d.cle, ecran);
    if (a) { admisVus.set(code + ' ' + d.cle, a.raison); continue; }
    const cle = [code, cfg.nom, ecran, d.cle].join('·'); if (vus.has(cle)) continue; vus.add(cle);
    trouves.push({ code, cfg: cfg.nom, ecran, quoi, cle: d.cle, n: d.n, ou: d.ou }); neuf++;
    if (process.env.EN_DIRECT !== '0') console.log(`    ✗ ${code} ${ecran} · ${quoi} — ${d.cle} ×${d.n} ${(d.ou || []).map((x) => '«' + x.t + '»@' + x.x + ',' + x.y).join(' / ').slice(0, 220)}`);
  }
  if (couche === 'ecran') { juger.options = r.options; juger.gestes = r.gestes; }
  if (neuf) {
    await pg.evaluate(() => { const e = document.querySelector('[data-banc-doublon]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
    await pg.waitForTimeout(200);
    trouves[trouves.length - 1].capture = await shot(pg, `${cfg.nom}-${ecran}-${quoi}`);
  }
}

async function visiter(nav, cfg, ecran, url, opts = {}) {
  let o;
  try {
    o = await ouvrir(nav, cfg, url);
    if (opts.panneau) { await o.pg.locator(`[data-sous-ouvrir="${opts.panneau}"]`).first().click({ timeout: 3000 }).catch(() => {}); await o.pg.waitForTimeout(900); }
    await juger(o.pg, cfg, ecran, 'ecran', 'ecran');
    const optionsEcran = juger.options || []; const gestesEcran = juger.gestes || [];
    if (ecran === 'settings' && opts.decouverts) for (const p of await o.pg.evaluate(() => [...document.querySelectorAll('[data-sous-ouvrir]')].map((x) => x.getAttribute('data-sous-ouvrir')))) opts.decouverts.push(['settings.' + p, url, p]);
    if (!FEUILLES) return;
    // Une même commande vue sur un autre écran (le « ⋯ », la loupe, la cloche) n'est ouverte qu'une fois par configuration.
    // `FEUILLES=entete` (le défaut) : seulement les menus et filtres de l'en-tête (« ⋯ », « Menu et compte », filtres, trier),
    // là où un geste du corps se redit ; `FEUILLES=tout` : chaque commande de l'écran (lent sur une machine chargée).
    const ENTETE = /^(plus|menu|⋯|…|options|actions|filtr|trier|tri\b|more|filter|sort)|menu et compte|plus d.actions|autres actions/i;
    const liste = (await o.pg.evaluate(candidats)).filter((t) => !NE_PAS_TOUCHER.test(t) && (MODE_FEUILLES === 'tout' || ENTETE.test(t)) && !FEUILLES_VUES.has(cfg.nom + '|' + url + '|' + t.replace(/\d+/g, '#'))).slice(0, MAX_FEUILLES);
    // (le « ⋯ » d'un écran n'est pas celui d'un autre : la clé porte l'écran)
    for (const t of liste) FEUILLES_VUES.add(cfg.nom + '|' + url + '|' + t.replace(/\d+/g, '#'));
    for (const t of liste) {
      try {
        const avant = await o.pg.evaluate(() => [...document.querySelectorAll('[role=dialog],[aria-modal=true],.vrm-sheet')].filter((d) => d.getClientRects().length).length);
        const ok = await o.pg.evaluate((tt) => { const e = [...document.querySelectorAll('.vrm-main button, .vrm-main [role=button], .vrm-main summary')].find((x) => !x.closest('[role=dialog],[aria-modal=true],.vrm-sheet') && x.getClientRects().length && (x.getAttribute('aria-label') || x.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50) === tt); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.setAttribute('data-banc-cible', '1'); return true; }, t);
        if (!ok) continue;
        const c = o.pg.locator('[data-banc-cible]').first();
        if (cfg.W < 600) await c.tap({ timeout: 1500 }).catch(() => c.click({ timeout: 1500 }).catch(() => {})); else await c.click({ timeout: 1500 }).catch(() => {});
        await o.pg.evaluate(() => document.querySelectorAll('[data-banc-cible]').forEach((e) => e.removeAttribute('data-banc-cible'))).catch(() => {});
        await o.pg.waitForTimeout(700);
        const apres = await o.pg.evaluate(() => [...document.querySelectorAll('[role=dialog],[aria-modal=true],.vrm-sheet')].filter((d) => d.getClientRects().length).length).catch(() => 0);
        if (apres > avant) await juger(o.pg, cfg, ecran, 'feuille', 'feuille «' + t.slice(0, 30) + '»', optionsEcran, gestesEcran, t);
        // revenir à l'écran de départ (refermer, sinon recharger)
        if (apres > avant) { await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(350); }
        const encore = await o.pg.evaluate(([u, n]) => location.search !== u || [...document.querySelectorAll('[role=dialog],[aria-modal=true],.vrm-sheet')].filter((d) => d.getClientRects().length).length > n, [new URL('http://x' + url).search, avant]).catch(() => true);
        if (encore) { await o.ctx.close().catch(() => {}); o = await ouvrir(nav, cfg, url); if (opts.panneau) { await o.pg.locator(`[data-sous-ouvrir="${opts.panneau}"]`).first().click({ timeout: 3000 }).catch(() => {}); await o.pg.waitForTimeout(800); } }
        else await o.pg.evaluate(() => document.querySelectorAll('[data-banc-doublon]').forEach((e) => { e.style.outline = ''; e.removeAttribute('data-banc-doublon'); })).catch(() => {});
      } catch (e) { if (!/context was destroyed|navigation|closed/.test(String(e.message))) trouves.push({ code: 'D0', cfg: cfg.nom, ecran, quoi: t, cle: 'clic', detail: String(e.message).slice(0, 160) }); await o.ctx.close().catch(() => {}); o = await ouvrir(nav, cfg, url); }
    }
  } catch (e) { trouves.push({ code: 'D0', cfg: cfg.nom, ecran, quoi: 'visite', cle: 'visite', detail: String(e.message || e).slice(0, 200) }); console.log('    ✗ D0 ' + ecran + ' — ' + String(e.message || e).slice(0, 120)); }
  finally { if (o) await o.ctx.close().catch(() => {}); }
}

if (require.main === module) (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let nav = await lancer();
  const t0 = Date.now();
  try {
    for (const cfg of CONFIGS) {
      const decouverts = [];
      // Un navigateur tombé (machine chargée : « Page crashed ») est relancé et l'écran revisité une fois — jamais compté comme jugé.
      const unEcran = async (ecran, url, opts) => {
        for (let essai = 0; essai < 2; essai++) {
          const n0 = trouves.length;
          await visiter(nav, cfg, ecran, url, opts);
          const tombe = trouves.slice(n0).some((t) => t.code === 'D0' && /closed|crashed/i.test(t.detail || ''));
          if (!tombe) break;
          if (essai === 0) { trouves.splice(n0); await nav.close().catch(() => {}); nav = await lancer(); }
        }
        process.stdout.write(`  · ${cfg.nom} ${ecran} — ${trouves.length} (${Math.round((Date.now() - t0) / 1000)} s)\n`);
      };
      for (const [ecran, url] of SEMIS) { if (FILTRE && !FILTRE.test(ecran)) continue; await unEcran(ecran, url, { decouverts }); }
      for (const [ecran, url, panneau] of decouverts) { if (FILTRE && !FILTRE.test(ecran)) continue; await unEcran(ecran, url, { panneau }); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  fs.writeFileSync(RAPPORT, JSON.stringify({ trouves, admis: [...admisVus].map(([k, r]) => ({ cle: k, raison: r })) }, null, 1));
  const par = {}; for (const t of trouves) par[t.code] = (par[t.code] || 0) + 1;
  console.log(`\n${trouves.length} doublons (${Math.round((Date.now() - t0) / 1000)} s) ${JSON.stringify(par)} · ${admisVus.size} répétitions admises`);
  for (const t of trouves) console.log(`  ✗ ${t.code} [${t.cfg}] ${t.ecran} · ${t.quoi} — ${t.cle} ×${t.n || ''} ${t.detail || ''} ${(t.ou || []).map((x) => '«' + x.t + '»@' + x.x + ',' + x.y + (x.dans ? ' ' + x.dans : '')).join(' / ').slice(0, 260)}`);
  console.log('rapport :', RAPPORT, '· captures :', SHOTS);
  process.exit(trouves.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

module.exports = { mesurer, ADMIS, ouvrir, SEMIS, phraseDeLApp };
