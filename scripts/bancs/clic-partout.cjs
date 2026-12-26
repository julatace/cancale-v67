// ════════════════════════════════════════════════════════════════════════════
//  BANC — CLIC PARTOUT (19 déc. 2026). Julien : « teste en conditions réelles les
//  différents boutons, absolument tout » ; « quand tu fais ça, ça doit marcher, sauf
//  si… » (et alors l'app dit pourquoi et quoi faire).
//
//  L'app RENDUE (dist/), une base INVENTÉE (le dépôt est public) : trois comptes Vinted,
//  1 000 annonces en ligne numérotées, 1 000 conversations (offres comprises), ventes,
//  achats, bordereaux, codes de retrait (`_base-volume`, `_base-messages-stock`), plus un
//  compte Leboncoin, un compte eBay et Vestiaire (formes de `tous-boutons`/`fiche-partout`).
//
//  PARTIE 1 — LE PARCOURS (`MODE=parcours`, défaut). Pour chaque configuration
//  (`CONFIGS=390s,390c,1512s,390s-en` : largeur, s = sombre / c = clair, -en = anglais) :
//  il ouvre chaque écran (liens profonds + tout écran DÉCOUVERT par un clic : colonne,
//  barre du bas, « Plus », menu, Réglages et chacun de ses panneaux, disque « + »), relève
//  les contrôles statiques, puis énumère TOUT ce qui se touche (button, a, [role=button],
//  [role=tab|switch|menuitem], summary, input, select) et le touche un par un, referme ce
//  qui s'est ouvert, revient. Codes :
//    C1 erreur JS / React (#31…) ou console.error     C2 écran blanc / garde-fou
//    C3 clic sans effet (ni DOM, ni écran, ni requête, ni focus, ni défilement, ni sortie)
//    C4 requête vers un hôte réel (hors base de banc, hors images)
//    C5 débordement horizontal de la page              C6 cible < 44 px au doigt
//    C7 texte coupé (ellipse) dans un bouton ou un titre
//    C8 texte français dans la passe anglaise          C9 « paire » dans un texte visible
//    C10 le même grand chiffre deux fois sur l'écran   C11 NaN / undefined / null / [object
//        Object] / Invalid Date / « 0,00 € » douteux    C12 deux boutons pleins sur un écran
//    C13 feuille sans fermer ni retour (ni Échap, ni à côté, ni retour, ni bouton)
//    C14 feuille SOUS la barre du bas (z-index)        C16 deux grands titres en tête d'écran
//    C15 geste destructif sans confirmation
//        (une écriture partie sur un clic « supprimer / republier / accepter… » sans feuille)
//  SÛR : toute écriture est répondue par le banc (rien n'est enregistré), `/api/**` aussi,
//  `window.open`, `print`, presse-papier, téléchargements et fichiers interceptés ; une
//  confirmation n'est JAMAIS acceptée (le banc ne touche que les boutons de l'écran, une
//  feuille ouverte est refermée) ; « se déconnecter » / « supprimer mon compte » ne sont
//  pas touchés (la scène S les juge à part).
//
//  PARTIE 2 — LES SCÉNARIOS (`MODE=scenarios`) : chaque fonction de l'app, cas normal et
//  cas d'exception (extension absente, « pas su », aucune donnée, hors ligne, base en panne,
//  sans abonnement), l'écran rendu, ce qu'il DIT (une raison + un geste attendus) ;
//  attendu / observé écrits dans le rapport (`RAPPORT=…json`) et une capture par ligne.
//
//  npm run build && node scripts/bancs/clic-partout.cjs
//  Réglages : CONFIGS, MAX_PAR_ECRAN (défaut 80), ECRANS=<regex>, SHOTS=<dossier>,
//  RAPPORT=<fichier.json>, BANC_DIST, BANC_PORT. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// Le design que Julien VOIT (le défaut de l'app), jamais le DOM d'avant le 17 nov. que les vieux bancs demandent (_garde-reseau).
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { chromium } = P;
const MODE = process.env.MODE || 'parcours';
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-clic-partout');
fs.mkdirSync(SHOTS, { recursive: true });
const RAPPORT = process.env.RAPPORT || path.join(SHOTS, 'rapport.json');
const MAX = Number(process.env.MAX_PAR_ECRAN) || 80;
const FILTRE = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null;
const CONFIGS = String(process.env.CONFIGS || '390s,390c,1512s,390s-en').split(',').map((c) => {
  const m = /^(\d+)([sc])(-en)?$/.exec(c.trim()); return m && { nom: c.trim(), W: Number(m[1]), sombre: m[2] === 's', langue: m[3] ? 'en' : 'fr' };
}).filter(Boolean);
const SUPA = /supabase\.co|\/rest\/v1|\/auth\/v1|\/storage\/v1|\/functions\/v1/;

// ── La base : inventée, au volume ─────────────────────────────────────────────
const ilYaH = (h) => new Date(Date.now() - h * 3600000).toISOString();
const MEMO = {};
function base(variante = '') { return MEMO[variante] || (MEMO[variante] = base0(variante)); }
function base0(variante = '') {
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
  // L'extension de CE navigateur, à jour, voit les trois comptes (sinon : variante « sans-extension »).
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  if (ext) { ext.data.ver = ext.data.code = process.env.EXT_VER || '5.709.0'; }
  if (variante === 'sans-extension') b.rows = b.rows.filter((r) => !/^ext_appareil_/.test(r.id));
  if (variante === 'un-compte') { const garde = b.accounts[0].vinted_user_id; const autres = b.accounts.slice(1).map((a) => String(a.vinted_user_id)); b.accounts = b.accounts.slice(0, 1); b.rows = b.rows.filter((r) => !autres.some((u) => r.id.includes('_' + u + '_') || r.id.endsWith('_' + u))); void garde; }
  if (variante === 'lbc-seul' || variante === 'ebay-seul') {
    b.accounts = []; b.rows = b.rows.filter((r) => variante === 'lbc-seul' ? /^lbc_/.test(r.id) : /^ebay_/.test(r.id));
    for (const k of Object.keys(m)) if (/^vinted_/.test(k)) delete m[k];
    m.vrm_plateformes_affichees = { sites: [variante === 'lbc-seul' ? 'leboncoin' : 'ebay'], at: ilYaH(48) };
  }
  if (variante === 'vide') { b.rows = []; b.accounts = []; for (const k of Object.keys(m)) if (!/^vrm_(bienvenue|visite|je_vends|configuration|parcours|bilan_minute)/.test(k)) delete m[k]; }
  return b;
}

// Ce qui est intercepté DANS la page (aucune sortie réelle) — comme tous-boutons.
const INIT = () => {
  window.__banc = { ouverts: [], copies: 0, imprime: 0, natifs: 0 };
  window.open = (u) => { window.__banc.ouverts.push(String(u || '')); return { closed: false, close() {}, focus() {}, location: { href: '' }, document: { write() {}, close() {} } }; };
  window.print = () => { window.__banc.imprime++; };
  try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { window.__banc.copies++; }, write: async () => { window.__banc.copies++; }, readText: async () => '' }, configurable: true }); } catch (_) {}
  try { navigator.share = async () => { window.__banc.copies++; }; } catch (_) {}
  const clic = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download') || /^blob:|^data:/.test(this.href)) { window.__banc.copies++; return; } return clic.call(this); };
  HTMLInputElement.prototype.showPicker = function () { window.__banc.copies++; };
  const clicIn = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__banc.copies++; return; } return clicIn.call(this); };
};

// Ouvre l'app (design-passe), puis la langue, l'abonnement, la panne… et recharge.
async function ouvrir(nav, cfg, url, { b = null, api = null, abonnement = true, abo = null, panne = null, horsLigne = false } = {}) {
  const o = await P.ouvrir(nav, { W: cfg.W, sombre: cfg.sombre, b: b || base(), url: '/manifest.webmanifest', api: api || B.apiVolume });
  const { pg, ctx } = o;
  o.reqs = []; o.ecritures = []; o.externes = []; o.console = [];
  pg.on('request', (r) => {
    const u = r.url(), m = r.method();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u) && !/\/api\//.test(u)) return;
    o.reqs.push(u);
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') o.ecritures.push(m + ' ' + u.replace(/^https?:\/\/[^/]+/, '').slice(0, 90));
    if (!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u) && !SUPA.test(u) && r.resourceType() !== 'image') o.externes.push(new URL(u).host + ' ' + r.resourceType());
  });
  pg.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (!/Failed to load resource|net::ERR_|status of 4\d\d|status of 5\d\d|wasm streaming compile|falling back to ArrayBuffer/.test(t)) o.console.push(t.slice(0, 200)); } });
  pg.on('dialog', (d) => { d.dismiss().catch(() => {}); });
  ctx.on('page', (p) => { p.close().catch(() => {}); });
  await pg.addInitScript(INIT);
  await pg.addInitScript((l) => { try { localStorage.setItem('vrm_langue', l); } catch (_) {} }, cfg.langue);
  if (abo) await pg.route('**/api/**', (r) => /mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) }) : r.fallback());
  if (!abonnement) await pg.route('**/api/**', (r) => /mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, acces: false, etat: 'aucun' }) }) : r.fallback());
  if (panne) await pg.route('**/rest/v1/**', (r) => panne(r) ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"indisponible"}' }) : r.fallback());
  await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' });
  await P.pret(pg);
  await attendreCharge(pg);
  if (horsLigne) { await ctx.setOffline(true); await pg.evaluate(() => window.dispatchEvent(new Event('offline'))); await pg.waitForTimeout(1200); }
  return o;
}

// Attendre la fin des squelettes (une capture ou un clic sur un écran en chargement ne juge rien).
async function attendreCharge(pg, ms = 25000) {
  await pg.waitForFunction(() => ![...document.querySelectorAll('[class*=squelette], [class*=skeleton], [data-squelette], .vrm-main [aria-busy=true]')].some((e) => e.getClientRects().length), null, { timeout: ms }).catch(() => {});
  await pg.waitForTimeout(400);
}

// ── Les écrans : liens profonds connus ; le reste est DÉCOUVERT par les clics ──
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
  ['compta', '/?tab=compta'], ['compta.factures', '/?tab=compta&section=factures'], ['communaute', '/?tab=communaute'],
  ['comptes-lies', '/?tab=vintedaccounts'], ['achats-masques', '/?tab=masques'], ['organisation', '/?tab=organisation'],
  ['emails', '/?tab=emails'], ['semaine', '/?tab=semaine'], ['automatisations', '/?tab=automatisations'], ['messites', '/?tab=messites'],
  ['premierspas', '/?tab=premierspas'], ['parrainage', '/?tab=parrainage'], ['extension', '/?tab=extension'], ['connexions', '/?tab=connexions'],
  ['serveur', '/?tab=serveur'], ['adistance', '/?tab=adistance'], ['espace_ebay', '/?tab=espace_ebay' /* (24 déc.) ce lien mène désormais à l'onglet d'entrée de l'espace eBay (la page eBay intermédiaire est retirée) : jugé là où il mène */], ['stockvinted', '/?tab=stockvinted'],
  ['plat_vinted', '/?tab=plat_vinted'], ['plat_vestiaire', '/?tab=plat_vestiaire'], ['plat_leboncoin', '/?tab=plat_leboncoin'], ['plat_ebay', '/?tab=plat_ebay'],
  ['litiges', '/?tab=litiges'], ['trancher', '/?tab=trancher'], ['catalog', '/?tab=catalog'], ['inventory', '/?tab=inventory'], ['sales', '/?tab=sales'],
  ['settings', '/?tab=settings'],
];
const NE_PAS_TOUCHER = /d[ée]connect|sign out|log out|supprimer (mon|le|ce) compte|delete (my )?account|effacer (toutes|mes) données/i;
const DESTRUCTIF = /supprim|republi|accept|refus|retirer partout|effacer|vider|delete|remove|accept|decline|annuler la vente|mettre en pause/i;

// ── Les contrôles statiques, DANS la page ─────────────────────────────────────
function controles({ tactile, langue, scope }) {
  const out = { C5: [], C6: [], C7: [], C8: [], C9: [], C10: [], C11: [], C12: [], C14: [], C16: [] };
  const vis = (el) => { if (!el.isConnected || el.closest('[inert],[hidden],.vrm-sr-only,.sr-only,[aria-hidden="true"]')) return false; if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && r.bottom > 0 && r.top < innerHeight * 3; };
  const nom = (el) => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '') + ' «' + (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50) + '»');
  // C5 : la page déborde à l'horizontale (hors conteneurs qui défilent exprès).
  const W = document.documentElement.clientWidth;
  if (document.scrollingElement.scrollWidth > W + 2) out.C5.push('page ' + document.scrollingElement.scrollWidth + '>' + W);
  for (const el of document.querySelectorAll(scope + ' *')) {
    if (el.children.length > 0 && !(el.innerText || '').trim()) continue;
    const r = el.getBoundingClientRect(); if (r.right <= W + 2 || r.width < 4) continue;
    if (!vis(el)) continue;
    let p = el.parentElement, defile = false;
    for (; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX) || cs.position === 'fixed') { defile = true; break; } }
    if (!defile) { out.C5.push(nom(el) + ' droite ' + Math.round(r.right) + '>' + W); if (out.C5.length > 6) break; }
  }
  // C6 / C7 / C12 : les commandes.
  const cmds = [...document.querySelectorAll(scope.split(',').map((s) => s + ' :is(button,a[href],[role=button],[role=tab],[role=switch],input:not([type=hidden]),select)').join(','))].filter(vis);
  const pleins = new Map();
  for (const c of cmds) {
    const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
    const enLigne = cs.display === 'inline' && c.parentElement && (c.parentElement.innerText || '').trim().length > (c.innerText || '').trim().length + 8;
    if (tactile && !enLigne && !c.closest('.vrm-lien-texte,[data-vrm-lien-texte]') && !/^(checkbox|radio)$/.test(c.type || '') && (r.height < 43.5 || r.width < 43.5)) {
      // la cible étendue (::before / padding d'un parent qui se touche) n'est pas visible au DOM : on prend la plus grande des deux
      const p = c.parentElement && c.parentElement.closest('label'); const rp = p ? p.getBoundingClientRect() : r;
      // la zone de toucher élargie par un ::after / ::before posé en absolu (inset négatif) compte : c'est elle que le doigt touche
      let eh = 0, ew = 0;
      for (const ps of ['::after', '::before']) { const z = getComputedStyle(c, ps); if (z.content === 'none' || z.position !== 'absolute') continue;
        const px = (v) => (/px$/.test(v) ? -Math.min(0, parseFloat(v)) : 0);
        eh = Math.max(eh, px(z.top) + px(z.bottom)); ew = Math.max(ew, px(z.left) + px(z.right)); }
      if (Math.max(r.height + eh, rp.height) < 43.5 || Math.max(r.width + ew, rp.width) < 43.5) out.C6.push(nom(c) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
    }
    if (c.classList.contains('sb-btn-plein') && r.top < innerHeight && r.bottom > 0) { const couche = c.closest('[role=dialog],[aria-modal=true],.vrm-sheet') || document.body; pleins.set(couche, (pleins.get(couche) || []).concat(nom(c))); }
  }
  for (const [, l] of pleins) if (l.length > 1) out.C12.push(l.join(' + '));
  // Les textes visibles.
  const textes = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) { const el = n.parentElement; const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t || !el || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue; if (!el.closest(scope.split(',').join(',')) || !vis(el)) continue; textes.push([t, el]); }
  for (const [t, el] of textes) {
    // C7 : texte coupé par une ellipse ou rogné dans une commande / un titre.
    const cs = getComputedStyle(el);
    if ((cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && t.length > 3 && !el.closest('.vrm-sensible,[class*=apercu],[class*=-nom],[class*=qui-nom]') && el.closest('button,[role=button],[role=tab],h1,h2,h3,.vrm-titre,[data-titre]')) out.C7.push(nom(el) + ' ' + el.scrollWidth + '>' + el.clientWidth);
    if (langue === 'fr' && /\bpaires?\b/i.test(t) && !el.closest('input,textarea,[contenteditable]')) out.C9.push(t.slice(0, 90));
    if (/\bNaN\b|\bundefined\b|\[object Object\]|Invalid Date|\bnull\b/.test(t)) out.C11.push(t.slice(0, 90));
    if (/(^|[^0-9])0,00\s?€/.test(t) && !/(frais|port|livraison)/i.test(t)) out.C11.push('0,00 € : ' + (el.closest('li,tr,[class*=tuile],[class*=rangee],section') || el).innerText.replace(/\s+/g, ' ').slice(0, 90));
    if (langue === 'en') {
      const fr = /\b(aucune?|ventes?|annonces?|colis|achats?|réglages|paramètres|aujourd[’']hui|vendue?s?|à (retirer|expédier|faire)|bordereaux?|toutes?|avec|pour|sans|depuis|semaine|mois|jours?|ton|tes|votre|vos|est|sont|pas su|il y a|ouvrir|fermer|voir|tout|rien|encore|déjà|compte|reçu|en ligne|modifier|enregistrer|annuler|retour|suivant|chargement|erreur|vérifier|relier)\b/i;
      if (fr.test(t) && /[a-zà-ÿ]{3}/i.test(t) && !el.closest('input,textarea,[translate=no],[data-donnee]')) out.C8.push(t.slice(0, 90));
    }
  }
  // C10 : le même grand chiffre deux fois (≥ 22 px, hors listes).
  const grands = new Map();
  for (const [t, el] of textes) { if (!/\d/.test(t) || t.length > 24) continue; const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 22) continue; if (el.closest('li,tr,[role=row],[role=listitem],[class*=liste] [class*=ligne]')) continue; if (el.closest('[role=dialog],.vrm-sheet') && !document.querySelector('[role=dialog]')) continue; const k = t.replace(/\s/g, ''); grands.set(k, (grands.get(k) || 0) + 1); }
  for (const [k, c] of grands) if (c > 1) out.C10.push(k + ' ×' + c);
  // C16 : deux grands titres en tête d'écran (le titre de la coque + l'en-tête de l'écran, ou deux noms différents).
  if (!document.querySelector('[role=dialog],[aria-modal=true],.vrm-sheet')) {
    const titres = [...document.querySelectorAll('h1, h2, [role=heading]')].filter((h) => vis(h) && parseFloat(getComputedStyle(h).fontSize) >= 26 && h.getBoundingClientRect().top < 260).map((h) => (h.innerText || '').trim()).filter(Boolean);
    if (titres.length > 1) out.C16.push(titres.join(' / '));
  }
  // C14 : une feuille ouverte passe SOUS la barre du bas.
  const barre = document.querySelector('.vrm-mobile-nav');
  const feuilles = [...document.querySelectorAll('[role=dialog],[aria-modal=true],.vrm-sheet')].filter(vis);
  if (barre && vis(barre) && feuilles.length) {
    const rb = barre.getBoundingClientRect();
    const f = feuilles[feuilles.length - 1]; const rf = f.getBoundingClientRect();
    if (rf.bottom > rb.top + 4 && rf.top < rb.top) { const x = rb.left + rb.width / 2, y = rb.top + rb.height / 2; const e = document.elementFromPoint(x, y); if (e && barre.contains(e) && !barre.contains(f) && !f.contains(barre)) out.C14.push('la barre du bas couvre ' + nom(f)); }
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].slice(0, 12);
  return out;
}

// L'état de la page (où l'on est, ce qui est ouvert) et l'énumération (signature stable).
const etatPage = (pg) => pg.evaluate(() => ({
  tab: (history.state || {}).vrmTab || new URLSearchParams(location.search).get('tab') || '', sub: (history.state || {}).vrmSub || '', feuille: !!(history.state || {}).vrmFeuille,
  ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran') || '',
  tombe: /pas pu s'afficher|Minified React error|is not defined|Cannot read prop/.test(document.body.innerText),
  blanc: !document.querySelector('.vrm-main') && !document.querySelector('[role=dialog]') || ((document.querySelector('.vrm-main') || {}).innerText || 'x').trim().length < 8,
  dlg: [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], .vrm-sheet, dialog[open]')].filter((d) => d.getClientRects().length).length,
  url: location.search,
}));
const ENUMERER = ([portee, marquer]) => {
  const racines = [...document.querySelectorAll(portee)];
  const vus = new Set(); const sortie = []; const compte = {};
  const sel = 'button, a, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], summary, input:not([type=hidden]), select, [onclick]';
  document.querySelectorAll('[data-banc-cible]').forEach((e) => e.removeAttribute('data-banc-cible'));
  for (const r of racines) for (const e of r.querySelectorAll(sel)) {
    if (vus.has(e)) continue; vus.add(e);
    if (e.closest('[hidden], [inert], .vrm-toasts, [role=dialog], [aria-modal=true], .vrm-sheet') && !r.closest('[role=dialog],[aria-modal=true],.vrm-sheet')) continue;
    const det = e.closest('details'); if (det && !det.open && !(e.matches('summary') && e.parentElement === det)) continue;
    if (e.parentElement && e.parentElement.closest(sel) && !e.matches('summary,input,select')) continue;
    const rr = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (!e.getClientRects().length || rr.width < 1 || rr.height < 1 || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const txt = (e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || e.getAttribute('placeholder') || e.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const datas = [...e.attributes].filter((a) => /^data-/.test(a.name) && !/^data-banc/.test(a.name) && a.value.length < 30).map((a) => a.name + '=' + a.value).sort().join(' ');
    const etats = ['aria-current', 'aria-pressed', 'aria-selected', 'aria-checked', 'aria-expanded'].filter((a) => e.hasAttribute(a)).map((a) => a + '=' + e.getAttribute(a)).join(' ');
    const b0 = e.tagName.toLowerCase() + (e.type ? ':' + e.type : '') + '|' + txt.replace(/\d+/g, '#') + '|' + datas.replace(/\d{3,}/g, '#') + '|' + etats;
    compte[b0] = (compte[b0] || 0) + 1;
    if (compte[b0] > 2) continue;   // une liste de 1 000 lignes : les deux premières suffisent
    const sig = b0 + '#' + compte[b0];
    if (marquer && sig === marquer) e.setAttribute('data-banc-cible', '1');
    sortie.push({ sig, txt, tag: e.tagName.toLowerCase(), type: e.type || '', href: e.tagName === 'A' ? e.getAttribute('href') : null, target: e.getAttribute('target') || '', disabled: !!(e.disabled || e.getAttribute('aria-disabled') === 'true'), etats });
  }
  return sortie;
};

const defauts = []; const vus = new Set(); let clics = 0; const ecransVus = new Set(); const captures = [];
const noter = (d) => { const cle = [d.code, d.cfg, d.ecran, d.sig || '', String(d.detail || '').slice(0, 80)].join('·'); if (vus.has(cle)) return; vus.add(cle); defauts.push(d); };
const shot = async (pg, nom, plein = false) => { const f = path.join(SHOTS, nom.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 110) + '.jpg'); await pg.screenshot({ path: f, type: 'jpeg', quality: 55, fullPage: plein }).catch(() => {}); return f; };

async function refermer(pg, avant) {
  const ouvert = async () => { const s = await etatPage(pg); return s.dlg > avant.dlg || (s.feuille && !avant.feuille); };
  if (!(await ouvert())) return { ouvert: false };
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  if (!(await ouvert())) return { ouvert: true, par: 'echap' };
  const f = pg.locator('[role="dialog"] [aria-label^="Fermer"], [role="dialog"] [aria-label^="Close"], .vrm-sheet [aria-label^="Fermer"], [aria-modal="true"] [aria-label^="Fermer"], [role="dialog"] [aria-label^="Retour"], [role="dialog"] [aria-label^="Back"]');
  if (await f.count()) { await f.last().click({ timeout: 1500 }).catch(() => {}); await pg.waitForTimeout(400); if (!(await ouvert())) return { ouvert: true, par: 'bouton' }; }
  const t = pg.locator('[role="dialog"] button, [aria-modal="true"] button, .vrm-sheet button').filter({ hasText: /^(Fermer|Annuler|Retour|Plus tard|Non|Close|Cancel|Back|Not now|×|✕|‹)/ });
  if (await t.count()) { await t.last().click({ timeout: 1500 }).catch(() => {}); await pg.waitForTimeout(400); if (!(await ouvert())) return { ouvert: true, par: 'bouton' }; }
  await pg.evaluate(() => history.back()); await pg.waitForTimeout(500);
  if (!(await ouvert())) return { ouvert: true, par: 'retour' };
  return { ouvert: true, par: null };
}

async function visiter(nav, cfg, nomE, url, decouverts, opts = {}) {
  const tactile = cfg.W < 600;
  let o = await ouvrir(nav, cfg, url);
  const portee = '.vrm-main, .vrm-mobile-nav, .vrm-atelier-rail, .vrm-barre-haut-droite, [data-plus], .vrm-tete';
  try {
    const e0 = await etatPage(o.pg);
    ecransVus.add(cfg.nom + ' ' + nomE);
    const cap = await shot(o.pg, `${cfg.nom}-${nomE}`);
    if (cfg.nom === '390s') captures.push([nomE, cap]);
    if (e0.tombe || e0.blanc) noter({ code: 'C2', cfg: cfg.nom, ecran: nomE, detail: e0.tombe ? 'garde-fou affiché à l’ouverture' : 'écran blanc à l’ouverture (' + e0.url + ')', capture: cap });
    for (const e of [...o.erreurs, ...o.console]) noter({ code: 'C1', cfg: cfg.nom, ecran: nomE, sig: '(ouverture)', detail: e });
    const st = await o.pg.evaluate(controles, { tactile, langue: cfg.langue, scope: '.vrm-main' });
    for (const [k, l] of Object.entries(st)) for (const x of l) noter({ code: k, cfg: cfg.nom, ecran: nomE, detail: x, capture: cap });
    // Réglages : chaque panneau devient un écran.
    if (nomE === 'settings') for (const p of await o.pg.evaluate(() => [...document.querySelectorAll('[data-sous-ouvrir]')].map((x) => x.getAttribute('data-sous-ouvrir')))) decouverts.push(['settings.' + p, url, p]);
    if (opts.panneau) { await o.pg.locator(`[data-sous-ouvrir="${opts.panneau}"]`).first().click({ timeout: 3000 }).catch(() => {}); await o.pg.waitForTimeout(900); await shot(o.pg, `${cfg.nom}-${nomE}`); }
    const prep = async () => { if (opts.panneau) { await o.pg.locator(`[data-sous-ouvrir="${opts.panneau}"]`).first().click({ timeout: 3000 }).catch(() => {}); await o.pg.waitForTimeout(800); } };
    const recharger = async () => { await o.ctx.close().catch(() => {}); o = await ouvrir(nav, cfg, url); await prep(); };
    const liste = await o.pg.evaluate(ENUMERER, [portee, null]);
    const depart = await etatPage(o.pg);
    let sale = false;
    for (const el of liste.slice(0, opts.max || MAX)) {
      if (el.disabled || NE_PAS_TOUCHER.test(el.txt)) continue;
      try {
      if (el.tag === 'a' && el.href && (/^(https?:|mailto:|tel:|sms:)/i.test(el.href) || el.target === '_blank')) continue;   // un lien sortant ne se suit pas
      if (sale) { await recharger(); sale = false; }
      const trouve = await o.pg.evaluate(ENUMERER, [portee, el.sig]).then(() => o.pg.locator('[data-banc-cible]').count());
      if (!trouve) continue;
      clics++;
      const avant = await etatPage(o.pg);
      const nErr = o.erreurs.length + o.console.length, nReq = o.reqs.length, nEcr = o.ecritures.length, nExt = o.externes.length;
      await o.pg.evaluate(() => {
        const c = document.querySelector('[data-banc-cible]'); if (!c) return; c.scrollIntoView({ block: 'center', inline: 'nearest' });
        window.__m = 0; window.__t = (document.body.innerText || '').replace(/[0-9]/g, ''); window.__c = c; window.__a = [...c.attributes].filter((a) => !/^data-banc/.test(a.name)).map((a) => a.name + '=' + a.value).join('|');
        window.__s = JSON.stringify([scrollX, scrollY, ...[...document.querySelectorAll('*')].filter((x) => x.scrollTop || x.scrollLeft).slice(0, 40).map((x) => x.scrollTop + ':' + x.scrollLeft)]);
        window.__f = document.activeElement; window.__b = JSON.stringify([window.__banc.ouverts.length, window.__banc.copies, window.__banc.imprime]);
        if (window.__o) window.__o.disconnect(); window.__o = new MutationObserver((ms) => { for (const m of ms) if (!(m.type === 'attributes' && /^data-banc/.test(m.attributeName))) window.__m++; });
        window.__o.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      });
      const loc = o.pg.locator('[data-banc-cible]').first();
      try {
        if (el.tag === 'select') { const v = await loc.evaluate((s) => { const x = [...s.options].find((op) => !op.selected && !op.disabled); return x ? x.value : null; }); if (v != null) await loc.selectOption(v, { timeout: 1500 }); }
        else if (el.tag === 'input' && /^(text|search|number|email|tel|url|password|)$/.test(el.type)) { await loc.fill(el.type === 'number' ? '12' : 'test', { timeout: 1500 }); }
        else if (tactile) await loc.tap({ timeout: 1500 }); else await loc.click({ timeout: 1500 });
      } catch (_) { await o.pg.evaluate(() => { const c = document.querySelector('[data-banc-cible]'); if (c) c.click(); }).catch(() => {}); }
      await o.pg.waitForTimeout(600);
      const apres = await etatPage(o.pg).catch(() => ({ tab: '?', dlg: 0 }));
      const vie = await o.pg.evaluate(() => {
        const sc = JSON.stringify([scrollX, scrollY, ...[...document.querySelectorAll('*')].filter((x) => x.scrollTop || x.scrollLeft).slice(0, 40).map((x) => x.scrollTop + ':' + x.scrollLeft)]);
        const c = window.__c; const at = c && c.isConnected ? [...c.attributes].filter((a) => !/^data-banc/.test(a.name)).map((a) => a.name + '=' + a.value).join('|') : '(parti)';
        return { mut: window.__m, change: at !== window.__a || (document.body.innerText || '').replace(/[0-9]/g, '') !== window.__t, scroll: sc !== window.__s, focus: document.activeElement !== window.__f && document.activeElement !== document.body, sorties: JSON.stringify([window.__banc.ouverts.length, window.__banc.copies, window.__banc.imprime]) !== window.__b };
      }).catch(() => ({ mut: 1, change: true }));
      const dit = { cfg: cfg.nom, ecran: nomE, sig: el.sig };
      const errs = [...o.erreurs, ...o.console].slice(nErr);
      for (const e of errs) noter({ code: 'C1', ...dit, detail: e, capture: await shot(o.pg, `C1-${cfg.nom}-${nomE}-${clics}`) });
      if (apres.tombe || (apres.blanc && !avant.blanc && !apres.dlg)) noter({ code: 'C2', ...dit, detail: apres.tombe ? 'garde-fou après le clic' : 'écran blanc après le clic', capture: await shot(o.pg, `C2-${cfg.nom}-${nomE}-${clics}`) });
      for (const x of o.externes.slice(nExt)) noter({ code: 'C4', ...dit, detail: x });
      const navigue = apres.tab !== avant.tab || apres.url !== avant.url;
      if (navigue && apres.tab) { const k = apres.url; if (!decouverts.some((d) => d[1] === '/' + k) && !SEMIS.some((s) => s[1] === '/' + k)) decouverts.push([nomE + '→' + (apres.tab + (apres.sub ? '.' + apres.sub : '')), '/' + k]); }
      const rien = !navigue && apres.dlg === avant.dlg && apres.feuille === avant.feuille && !vie.change && vie.mut < 3 && !vie.scroll && !vie.focus && !vie.sorties && o.reqs.length === nReq && !errs.length;
      if (rien) noter({ code: 'C3', ...dit, detail: 'aucun effet visible (mutations ' + vie.mut + ')', capture: await shot(o.pg, `C3-${cfg.nom}-${nomE}-${clics}`) });
      const ouvreFeuille = apres.dlg > avant.dlg || (apres.feuille && !avant.feuille);
      // (la langue rangée sur le compte — le faux GET /auth/v1/user du banc n'en porte pas — et le journal du robot ne sont pas des gestes)
      const gestes = o.ecritures.slice(nEcr).filter((w) => !/\/auth\/v1\/user|vrm_robot_conseils|vrm_usage|vrm_vu\b|mode=mesures/.test(w));
      if (DESTRUCTIF.test(el.txt) && gestes.length && !ouvreFeuille) noter({ code: 'C15', ...dit, detail: 'écriture sans confirmation : ' + gestes.join(' ; ').slice(0, 160) });
      if (ouvreFeuille) {
        const stf = await o.pg.evaluate(controles, { tactile, langue: cfg.langue, scope: '[role=dialog], [aria-modal=true], .vrm-sheet' });
        for (const [k, l] of Object.entries(stf)) if (k !== 'C5') for (const x of l) noter({ code: k, ...dit, detail: '(feuille) ' + x });
        if (cfg.nom === '390s') await shot(o.pg, `feuille-${cfg.nom}-${nomE}-${clics}`);
      }
      const f = await refermer(o.pg, avant);
      if (f.ouvert && !f.par) { noter({ code: 'C13', ...dit, detail: 'feuille qui ne se ferme ni par Échap, ni par un bouton, ni par retour', capture: await shot(o.pg, `C13-${cfg.nom}-${nomE}-${clics}`) }); sale = true; continue; }
      let now = await etatPage(o.pg).catch(() => ({}));
      if (now.tab !== depart.tab || now.url !== depart.url) { await o.pg.evaluate(() => history.back()).catch(() => {}); await o.pg.waitForTimeout(700); now = await etatPage(o.pg).catch(() => ({})); }
      if (now.tab !== depart.tab || now.url !== depart.url || now.dlg > depart.dlg || el.tag === 'input' || el.tag === 'select') sale = true;
      } catch (e) {
        // Un clic qui RECHARGE la page (« Recharger la dernière version »…) détruit le contexte : c'est son effet, on recharge.
        if (!/Execution context was destroyed|navigation|Target closed|has been closed/.test(String(e.message))) noter({ code: 'C0', cfg: cfg.nom, ecran: nomE, sig: el.sig, detail: 'clic non jugé : ' + String(e.message || e).slice(0, 160) });
        sale = true;
      }
    }
  } catch (e) { noter({ code: 'C0', cfg: cfg.nom, ecran: nomE, detail: 'le banc n’a pas pu visiter : ' + String(e.message || e).slice(0, 200) }); }
  finally { await o.ctx.close().catch(() => {}); }
}

async function parcours(nav) {
  const t0 = Date.now();
  for (const cfg of CONFIGS) {
    const decouverts = [];
    const file = SEMIS.filter(([n]) => !FILTRE || FILTRE.test(n)).map((s) => [...s]);
    const faits = new Set();
    // Les écrans de la configuration principale sont tous touchés ; les autres, un tiers des commandes (MAX/3).
    const maxCfg = cfg.nom === CONFIGS[0].nom ? MAX : Math.max(15, Math.round(MAX / 3));
    while (file.length || decouverts.length) {
      const [nomE, url, panneau] = file.length ? file.shift() : decouverts.shift();
      const cle = url + '|' + (panneau || ''); if (faits.has(cle)) continue; faits.add(cle);
      if (faits.size > 140) break;
      const sauve = MAX; await visiter(nav, cfg, nomE, url, decouverts, { panneau, max: maxCfg });
      process.stdout.write(`  · ${cfg.nom} ${nomE} — ${clics} clics, ${defauts.length} défauts (${Math.round((Date.now() - t0) / 1000)} s)\n`);
      void sauve;
    }
  }
}

// ── PARTIE 2 : les scénarios ─────────────────────────────────────────────────
const lire = (pg, sel = '.vrm-main') => pg.evaluate((s) => { const r = document.querySelector(s) || document.body; return (r.innerText || '').replace(/\s+/g, ' ').trim(); }, sel);
const pleinsVisibles = (pg) => pg.evaluate(() => [...document.querySelectorAll('.sb-btn-plein, button')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().top < innerHeight).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 30));
const SCENARIOS = [
  // [fonction, cas, url, options, attendu (texte), juge(texte, état) → bool]
  ['Ventes', 'normal : ventes de 3 comptes', '/?tab=ventes&site=vinted', {}, 'des ventes listées, un N° par vente, montants', (t) => /€/.test(t) && /N°/.test(t)],
  ['Ventes', 'extension absente', '/?tab=ventes&site=vinted', { variante: 'sans-extension' }, 'ventes lisibles ; les gestes sur Vinted éteints avec la raison (extension)', (t) => /€/.test(t)],
  ['Ventes', 'aucune donnée', '/?tab=ventes', { variante: 'vide' }, 'un état vide qui dit quoi faire (relier un compte / installer l’extension)', (t) => /(extension|relier|compte|aucune|rien)/i.test(t)],
  ['Ventes', 'base en panne', '/?tab=ventes', { panne: () => true }, 'la panne dite une fois, jamais « tout est à jour », jamais 0 vente', (t, s) => !/tout est à jour/i.test(s)],
  ['Ventes', 'pas su (commandes illisibles)', '/?tab=ventes&site=vinted', { panne: (r) => /orders_sold/.test(decodeURIComponent(r.request().url())) }, '« — » ou « pas su » avec la raison, jamais 0', (t) => !/(^|\s)0 vente/i.test(t)],
  ['Achats', 'normal', '/?tab=achats&site=vinted', {}, 'des achats listés avec leur état', (t) => /€/.test(t)],
  ['Achats', 'aucune donnée', '/?tab=achats', { variante: 'vide' }, 'état vide qui dit quoi faire', (t) => /(extension|relier|compte|aucun|rien)/i.test(t)],
  ['Colis à poster', 'normal', '/?tab=cat_bord&onglet=envoyer', {}, 'colis à envoyer, « Imprimer » disponible', (t) => /(imprim|bordereau)/i.test(t)],
  ['Colis à poster', 'aucune donnée', '/?tab=cat_bord&onglet=envoyer', { variante: 'vide' }, 'état vide clair', (t) => t.length > 10],
  ['Colis à retirer', 'normal', '/?tab=cat_bord&onglet=retirer', {}, 'colis à retirer avec le code et le lieu', (t) => /(retir|code)/i.test(t)],
  ['Colis à retirer', 'hors ligne', '/?tab=cat_bord&onglet=retirer', { horsLigne: true }, 'les codes restent visibles hors ligne (codes de retrait hors ligne)', (t) => /(retir|code)/i.test(t)],
  ['Bordereaux', 'normal', '/?tab=cat_bord', {}, 'bordereaux prêts à imprimer', (t) => /(imprim|bordereau|prêt)/i.test(t)],
  ['Stock et N°', 'normal : 1 000 annonces', '/?tab=garage', {}, 'le stock avec ses N°, sans lenteur', (t) => /\d/.test(t)],
  ['Stock et N°', 'aucune donnée', '/?tab=garage', { variante: 'vide' }, 'état vide clair', (t) => t.length > 10],
  ['Annonces', 'normal : 1 000 annonces', '/?tab=annonces&site=vinted', {}, 'les annonces listées, total juste', (t) => /1\s?0\d\d|1 000|1000/.test(t)],
  ['Annonces', 'extension absente', '/?tab=annonces&site=vinted', { variante: 'sans-extension', fiche: true }, 'la fiche se lit ; ses gestes Vinted éteints avec la raison', (t, s, x) => /(extension|onglet vinted|ouvre vinted)/i.test(x.fiche || '')],
  ['Annonces', 'sans abonnement', '/?tab=annonces&site=vinted', { abonnement: false }, 'extrait net, le reste flouté, l’offre d’abonnement', (t) => /(abonn|essai|offre|S’abonner|Solo|Pro)/i.test(t)],
  ['Republier', 'normal', '/?tab=republier', {}, 'l’atelier : choisir, ordre, espacement, lancer', (t) => /republi/i.test(t)],
  ['Republier', 'extension absente', '/?tab=annonces&site=vinted', { variante: 'sans-extension', fiche: true, geste: /Republier/ }, 'rien ne part ; « ouvre Vinted / installe l’extension »', (t, s, x) => /(extension|onglet vinted|ouvre vinted)/i.test(x.fiche || '') && !x.ecrituresVinted],
  ['Studio photo', 'normal', '/?tab=menu', { studio: true }, 'le studio s’ouvre depuis le « + »', (t, s, x) => !!x.studio],
  ['Messages et offres', 'normal', '/?tab=messages&site=vinted', {}, 'conversations par compte, offres visibles', (t) => /(offre|€)/i.test(t)],
  ['Messages et offres', 'extension absente', '/?tab=messages&site=vinted', { variante: 'sans-extension' }, 'lire oui, répondre/accepter éteint avec la raison', (t) => t.length > 10],
  ['Favoris', 'normal', '/?tab=messages&site=vinted&vue=favoris', {}, 'favoris et envoi sur son clic', (t) => /favori/i.test(t)],
  ['Argent / URSSAF', 'normal', '/?tab=dashboard', {}, 'reçu daté au versement, couverture dite', (t) => /€/.test(t)],
  ['Argent / URSSAF', 'aucune donnée', '/?tab=dashboard', { variante: 'vide' }, '« — » et la raison, jamais « 0,00 € »', (t) => !/(^|\s)0,00\s?€/.test(t)],
  ['Compta', 'normal', '/?tab=compta', {}, 'CA déclaré, mois, « J’ai déclaré »', (t) => /(URSSAF|déclar)/i.test(t)],
  ['Communauté', 'normal', '/?tab=communaute', {}, 'l’écran communauté', (t) => t.length > 20],
  ['Communauté', 'hors ligne', '/?tab=communaute', { horsLigne: true }, 'dit hors ligne, rien de cassé', (t) => t.length > 10],
  ['Réglages', 'normal', '/?tab=settings', {}, 'panneaux de réglages', (t) => /(compte|langue|apparence)/i.test(t)],
  ['Abonnement', 'sans abonnement', '/?tab=settings', { abonnement: false }, 'l’offre (Solo 16,99 € / Pro 19,99 €) et le geste', (t) => /(16,99|19,99|abonn)/i.test(t)],
  ['Aujourd’hui', 'normal', '/?tab=journee', {}, 'le résumé du jour, gestes à faire', (t) => /€/.test(t)],
  ['Aujourd’hui', 'base en panne', '/?tab=journee', { panne: () => true }, 'la panne dite une fois, pas d’écran blanc', (t, s) => t.length > 10 && !/tout est à jour/i.test(s)],
  ['Aujourd’hui', 'aucune donnée', '/?tab=journee', { variante: 'vide' }, 'premiers pas : relier un site, installer l’extension', (t) => /(relier|extension|commenc|premier)/i.test(t)],
  ['Connexion', 'sans session', '/?tab=journee', { sansSession: true }, 'l’écran de connexion : e-mail, mot de passe, créer un compte', (t, s) => /(connexion|connecter|mot de passe|e-mail)/i.test(s)],
  ['Inscription', 'sans session, « Créer un compte »', '/?tab=journee', { sansSession: true, inscription: true }, 'le formulaire d’inscription : e-mail, mot de passe, CGV', (t, s) => /(mot de passe)/i.test(s) && /(créer|inscri)/i.test(s)],
];
async function scenarios(nav) {
  const cfg = CONFIGS[0] || { nom: '390s', W: 390, sombre: true, langue: 'fr' };
  const lignes = [];
  for (const [fonction, cas, url, op, attendu, juge] of SCENARIOS) {
    if (FILTRE && !FILTRE.test(fonction + ' ' + cas)) continue;
    let o;
    try {
      if (op.sansSession) {
        o = await P.ouvrir(nav, { W: cfg.W, sombre: cfg.sombre, b: base(), url, sansSession: true, api: B.apiVolume });
        await o.pg.waitForTimeout(3500); o.console = []; o.ecritures = [];
        if (op.inscription) { const c = o.pg.getByRole('button', { name: /Créer un compte|S[’']inscrire|Inscription|Pas encore de compte/i }).first(); if (await c.count()) { await c.click({ timeout: 2000 }).catch(() => {}); await o.pg.waitForTimeout(900); } }
      } else o = await ouvrir(nav, cfg, url, { b: base(op.variante || ''), abonnement: op.abonnement !== false, panne: op.panne || null, horsLigne: !!op.horsLigne });
      const x = {};
      if (op.studio) {
        const st = o.pg.locator('[data-menu-studio], [data-studio-ouvrir]').first();
        if (await st.count()) { await st.click({ timeout: 2000 }).catch(() => {}); await o.pg.waitForTimeout(2000); }
        x.studio = await o.pg.evaluate(() => !!document.querySelector('.stu-terminer, [data-studio-photo], [data-studio-ouvrir], [data-studio-cadre]'));
      }
      if (op.fiche) {   // la fiche du premier article, puis (facultatif) le geste nommé : ce que la fiche dit sans extension
        const r = o.pg.locator('.n-ar[data-ad-rangee] .n-ar-corps').first();
        if (await r.count()) { await r.click({ timeout: 3000 }).catch(() => {}); await o.pg.waitForTimeout(1500); }
        const avant = o.ecritures.length;
        if (op.geste) { const g = o.pg.getByRole('button', { name: op.geste }).first(); if (await g.count()) { await g.click({ timeout: 2000 }).catch(() => {}); await o.pg.waitForTimeout(1200); } }
        x.fiche = await lire(o.pg, 'body');
        x.ecrituresVinted = o.ecritures.slice(avant).some((e) => /vinted\.fr/.test(e.url || e));
      }
      const t = await lire(o.pg); const s = await lire(o.pg, 'body');
      const etat = await etatPage(o.pg);
      const ok = !etat.tombe && !!juge(t, s, x);
      const cap = await shot(o.pg, `scen-${fonction}-${cas}`);
      const obs = (etat.tombe ? 'GARDE-FOU · ' : '') + s.slice(0, 260);
      lignes.push({ fonction, cas, attendu, observe: obs, ok, erreurs: [...(o.erreurs || []), ...(o.console || [])].slice(0, 3), capture: cap, boutons: (await pleinsVisibles(o.pg)).slice(0, 12) });
      console.log(`${ok ? 'OK ' : 'KO '} ${fonction} · ${cas} — ${obs.slice(0, 150)}`);
    } catch (e) { lignes.push({ fonction, cas, attendu, observe: 'ÉCHEC du banc : ' + String(e.message || e).slice(0, 160), ok: false }); console.log('KO  ' + fonction + ' · ' + cas + ' — échec ' + String(e.message).slice(0, 120)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  return lignes;
}

// ── PARTIE 3 : un vendeur ORDINAIRE (19 déc., Julien : « tout ce qui est fait pour moi doit aussi être fait pour les
//    utilisateurs ») — pas le propriétaire de l'installation. Profils × écrans ; les écrans du propriétaire restent fermés.
const ABO = {
  proprietaire: { ok: true, proprietaire: true, acces: true },
  solo: { ok: true, proprietaire: false, acces: true, statut: 'active', plan: 'solo', configure: true, prixAbonnement: { texte: '16,99 € / mois', montant: 16.99, devise: 'EUR', intervalle: 'month' } },
  pro: { ok: true, proprietaire: false, acces: true, statut: 'active', plan: 'pro', configure: true, prixAbonnement: { texte: '19,99 € / mois', montant: 19.99, devise: 'EUR', intervalle: 'month' } },
  essai: { ok: true, proprietaire: false, acces: true, statut: 'trialing', plan: 'solo', configure: true, finPeriode: new Date(Date.now() + 2 * 86400000).toISOString() },
  sans: { ok: true, proprietaire: false, acces: false, lecture: true, configure: true },
};
const PROFILS = [
  ['propriétaire, 3 comptes', 'proprietaire', ''],
  ['vendeur Solo, 3 comptes', 'solo', ''],
  ['vendeur Pro, 3 comptes', 'pro', ''],
  ['vendeur Solo, 1 compte', 'solo', 'un-compte'],
  ['vendeur Leboncoin seul', 'solo', 'lbc-seul'],
  ['vendeur eBay seul', 'solo', 'ebay-seul'],
  ['nouveau vendeur (essai, aucune donnée)', 'essai', 'vide'],
  ['vendeur sans abonnement', 'sans', ''],
];
const ECRANS_PROFIL = [['journee', '/?tab=journee'], ['annonces', '/?tab=annonces'], ['ventes', '/?tab=ventes'], ['achats', '/?tab=achats'], ['argent', '/?tab=dashboard'], ['compta', '/?tab=compta'], ['messages', '/?tab=messages'], ['settings', '/?tab=settings'], ['menu', '/?tab=menu']];
const ECRANS_PROPRIO = [['serveur', '/?tab=serveur'], ['adistance', '/?tab=adistance'], ['pilotage', '/?tab=settings&section=pilotage'], ['signalements', '/?tab=settings&section=signalements'], ['demandesaide', '/?tab=settings&section=demandesaide'], ['admin', '/admin']];
async function profils(nav) {
  const cfg = CONFIGS[0] || { nom: '390s', W: 390, sombre: true, langue: 'fr' };
  const lignes = [];
  for (const [nomP, abo, variante] of PROFILS) {
    if (FILTRE && !FILTRE.test(nomP)) continue;
    for (const [nomE, url] of [...ECRANS_PROFIL, ...(abo === 'proprietaire' || abo === 'solo' ? ECRANS_PROPRIO : [])]) {
      let o;
      try {
        o = await ouvrir(nav, cfg, url, { b: base(variante), abo: ABO[abo] });
        const etat = await etatPage(o.pg);
        const t = await lire(o.pg, 'body');
        const panneaux = nomE === 'settings' ? await o.pg.evaluate(() => [...document.querySelectorAll('[data-sous-ouvrir]')].map((x) => x.getAttribute('data-sous-ouvrir'))) : null;
        const menu = nomE === 'menu' ? await o.pg.evaluate(() => [...document.querySelectorAll('.vrm-main button, .vrm-main a')].map((x) => (x.innerText || x.getAttribute('aria-label') || '').trim().split('\n')[0]).filter(Boolean)) : null;
        const cap = await shot(o.pg, `profil-${nomP}-${nomE}`);
        lignes.push({ profil: nomP, ecran: nomE, url, tab: etat.tab, ecranMonte: etat.ecran, tombe: etat.tombe, blanc: etat.blanc, texte: t.slice(0, 400), panneaux, menu, erreurs: [...o.erreurs, ...o.console].slice(0, 3), capture: cap });
        console.log(`${etat.tombe || etat.blanc ? 'KO ' : 'ok '} ${nomP} · ${nomE} → ${etat.tab}/${etat.ecran}${o.erreurs.length ? ' ERREUR ' + o.erreurs[0] : ''} — ${t.slice(0, 120)}`);
      } catch (e) { lignes.push({ profil: nomP, ecran: nomE, echec: String(e.message).slice(0, 160) }); console.log('KO  ' + nomP + ' · ' + nomE + ' — ' + String(e.message).slice(0, 100)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  }
  return lignes;
}

module.exports = { base, ouvrir, attendreCharge, controles, ABO };
if (require.main === module) (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const t0 = Date.now(); let scen = null;
  try {
    if (MODE === 'scenarios') scen = await scenarios(nav); else if (MODE === 'profils') scen = await profils(nav); else await parcours(nav);
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  const ordre = ['C0', 'C2', 'C1', 'C15', 'C13', 'C14', 'C4', 'C3', 'C11', 'C5', 'C16', 'C12', 'C10', 'C8', 'C9', 'C7', 'C6'];
  defauts.sort((a, b) => ordre.indexOf(a.code) - ordre.indexOf(b.code));
  const parCode = {}; for (const d of defauts) parCode[d.code] = (parCode[d.code] || 0) + 1;
  fs.writeFileSync(RAPPORT, JSON.stringify({ ecrans: [...ecransVus], clics, parCode, defauts, scenarios: scen, captures }, null, 1));
  if (scen && MODE === 'profils') { console.log(`\n${scen.length} lignes — ${RAPPORT}`); process.exit(0); }
  if (scen) { const ko = scen.filter((l) => !l.ok).length; console.log(`\n${scen.length} scénarios, ${ko} à regarder — ${RAPPORT}`); process.exit(ko ? 1 : 0); }
  console.log(`\n${ecransVus.size} écrans, ${clics} éléments touchés, ${defauts.length} défauts (${Math.round((Date.now() - t0) / 1000)} s)`);
  console.log(JSON.stringify(parCode));
  for (const d of defauts.slice(0, 400)) console.log(`  ✗ ${d.code} [${d.cfg}] ${d.ecran} · ${String(d.sig || '').slice(0, 80)} — ${String(d.detail).slice(0, 200)}`);
  console.log('rapport :', RAPPORT, '· captures :', SHOTS);
  process.exit(defauts.some((d) => /^C[0-2]$|^C1[345]$/.test(d.code)) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
