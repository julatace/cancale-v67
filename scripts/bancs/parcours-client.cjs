process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_garde-reseau.cjs');   // rien ne joint la vraie base, ni Stripe, ni Internet
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PARCOURS D'UN NOUVEAU CLIENT, OFFRE PAR OFFRE » (24 déc. 2026, lancement — Julien : « tout doit être parfait »)
//
//  Un banc CHEF D'ORCHESTRE : il ne recopie aucun banc, il COMPOSE leurs pièces et ajoute ce qui manquait (le chemin entier,
//  pour chaque offre, avec le VRAI serveur derrière l'écran) :
//    · la vraie route api/compte.js contre un faux Stripe qui a un état (scripts/_monde-paiement.cjs, complété par
//      scripts/_monde-offres.cjs, extrait d'offre-999-parcours.cjs) — l'APP lui parle : `mode=abonnement`, `essai-sans-carte`,
//      `checkout` partent de l'écran et sont exécutés par la route ; la page Stripe est INTERCEPTÉE (le client « paie 4242 »,
//      le webhook signé pose le plan, puis le retour sur `success_url`) ;
//    · le vrai dist/ servi par design-passe.cjs (`ouvrir`, garde réseau, fausse base PostgREST) ;
//    · les bases inventées : celle du compte neuf (compte-neuf.cjs : profils seuls), celle d'un compte relié (design-passe
//      `base`, comptes et dressings inventés), les lignes eBay d'ebay-seul.cjs ; les profils de navigation-sites.cjs ;
//    · les juges d'abonnement-propre.cjs (aperçu : aucune ligne nette, flou `inert`) et d'essentiel-extension.cjs (9,99 € Vinted :
//      carte à la place de l'écran, UNE île « Passer à 19,99 € ») ; la règle des écrans est LUE dans api/_lib/plan-regle.js
//      (`porteeApp`, `ecranAppOuvert`), jamais réécrite ici.
//
//  OFFRES (CLAUDE.md §3 « Offres », décisions des 23–24 déc.) : gratuit · 999-vinted · 999-ebay · 1999-vinted · 1999-ebay · 2499.
//  ÉTAPES, pour chacune (390 tactile et 1512, clair et sombre) :
//    accueil   la vitrine publique (sans session) : rendue, le geste « Essayer » ≥ 44 px ;
//    tarifs    /tarifs : la carte de l'offre, son prix (la source), son geste ≥ 44 px, qui mène à l'inscription ;
//    inscr     l'inscription : le formulaire, « Créer mon compte » ≥ 44 px (le parcours du code : inscription-parcours,
//              parcours-inconnu) ;
//    offre     connecté (compte neuf, Gratuit) : l'écran Abonnement ouvert sur SON offre, le site choisi, l'essai ≥ 44 px ;
//    essai     son toucher « Essayer 3 jours » : la ROUTE range l'essai, l'écran relit l'abonnement (plan de l'offre) ;
//    paiement  CGV cochées, « S'abonner » : la route ouvre la session, la page Stripe interceptée paie, le webhook pose le plan,
//              le retour dit « Abonné » ; le serveur dit statut actif et le plan de l'offre ;
//    demarrage le premier démarrage d'un compte NEUF (rien lu) : ni écran blanc, ni garde-fou, ni connexion ; la barre ;
//    extension la page de l'extension propose le paquet (lien du zip ou fiche du Web Store) — eBay seul : sans objet ;
//    relie     un compte relié (lignes harvest_* / ebay_* inventées) : la barre = Ma journée · les sites de SON offre · Stock ·
//              Argent ; toucher son site ;
//    annonces  ses annonces : nettes (offre complète, 9,99 € eBay), floutées `inert` sans aucune ligne nette (Gratuit), ou fermées
//              par UNE île « Passer à 19,99 € » (9,99 € Vinted) ;
//    menu      le Menu : les sites hors offre floutés (« offre supérieure »), Leboncoin et Vestiaire « Arrive bientôt » ;
//    montee    un écran hors offre : l'île de montée (9,99 €), la feuille 24,99 € (un site hors offre), rien de fermé (24,99 €).
//  À chaque étape rendue : aucune erreur de page ni erreur React à la console, aucun garde-fou (« Une erreur »), aucun écran
//  de connexion une fois connecté, aucun écran vide ; une capture (REGARDÉE : `SHOTS`).
//  Le tableau final : offre × étape, ✅ / ❌ + la raison.
//
//  `BANC_OFFRE=999-vinted` (une ou plusieurs, virgules) · `VUES=390s,390c,1512s,1512c` · `SHOTS=<dossier>` · `BANC_DIST` · `BANC_PORT`.
//  Aucune donnée réelle (le dépôt est public) ; aucune écriture en base réelle ; aucun appel à Stripe réel.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const P = require('./design-passe.cjs');
const MS = require('./_base-messages-stock.cjs');
const S_EBAY = require('./ebay-seul.cjs');
const PX = require('./_prix-offres.cjs');
const { creerMonde, appeler, livrer, brancherEnv, remplirMentions, uuid } = require(path.join(__dirname, '..', '_monde-paiement.cjs'));
const { completerMonde } = require(path.join(__dirname, '..', '_monde-offres.cjs'));
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VUES = liste('VUES', '390s,390c,1512s,1512c');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ATTENTE = Number(process.env.ATTENTE || 3500);
const ORIGINE = `http://localhost:${P.PORT}`;
const VERSION_EXT = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;

// ── Les offres : ce qu'on joue, et la portée de l'app que la décision de Julien leur donne ─────────────────────────────────────────
const OFFRES = [
  { id: 'gratuit', plan: 'gratuit', site: null, sites: ['vinted'], prix: null, portee: 'apercu' },
  { id: '999-vinted', plan: 'extension', site: 'vinted', sites: ['vinted'], prix: PX.EXTENSION, portee: 'extension' },
  { id: '999-ebay', plan: 'extension', site: 'ebay', sites: ['ebay'], prix: PX.EXTENSION, portee: 'ebay' },
  { id: '1999-vinted', plan: 'pro', site: 'vinted', sites: ['vinted'], prix: PX.PRO, portee: 'complete' },
  { id: '1999-ebay', plan: 'pro', site: 'ebay', sites: ['ebay'], prix: PX.PRO, portee: 'complete' },
  { id: '2499', plan: 'illimite', site: null, sites: ['vinted', 'ebay'], prix: PX.ILLIMITE, portee: 'complete' },
].filter((o) => !process.env.BANC_OFFRE || process.env.BANC_OFFRE.split(',').includes(o.id));
const ETAPES = ['accueil', 'tarifs', 'inscr', 'offre', 'essai', 'paiement', 'demarrage', 'extension', 'relie', 'annonces', 'menu', 'montee'];
const TOUS_SITES = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];

// ── Le tableau : offre × étape, une case = la PIRE des vues (un rouge sur une vue rougit la case), raison gardée ────────────────
const tableau = {};   // tableau[offre][etape] = { ok, n, raisons: [] }
let ko = 0, ok = 0;
// `constat` : un écart RAPPORTÉ (⚠️) sans rougir le banc — une décision de produit à prendre, décrite dans la passation.
function note(offre, etape, vue, bon, quoi, det, { constat = false } = {}) {
  const t = (tableau[offre] = tableau[offre] || {});
  const c = (t[etape] = t[etape] || { ok: true, n: 0, raisons: [], constats: [], sansObjet: false });
  c.n++;
  const d = det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 260) : '';
  if (bon) ok++; else if (constat) { if (!c.constats.includes(quoi + d)) c.constats.push(quoi + d); } else { ko++; c.ok = false; c.raisons.push(`${vue} ${quoi}${d}`); }
  console.log(`${bon ? '  ✅' : constat ? '  ⚠️' : '  ❌'} [${offre} · ${vue}] ${etape} · ${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`);
}
const sansObjet = (offre, etape, pourquoi) => { const t = (tableau[offre] = tableau[offre] || {}); t[etape] = t[etape] || { ok: true, n: 0, raisons: [], constats: [], sansObjet: true, pourquoi }; };

// ── Les bases inventées ────────────────────────────────────────────────────────────────────────────────────────────────────
const copie = (x) => JSON.parse(JSON.stringify(x));
const LIGNES_SITES = ['lbc_accounts', 'lbc_listings', 'vc_session', 'vc_listings', 'ebay_orders', 'lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes'];
// Un compte relié (design-passe `base` : comptes Vinted et dressings inventés ; profils de navigation-sites) aux sites de l'offre.
function baseReliee(sites) {
  const b = P.base();
  b.rows = b.rows.filter((r) => !LIGNES_SITES.includes(r.id));
  const m = b.main[0].data;
  delete m.vrm_onglets_barre; delete m.vrm_barres;
  m.vrm_plateformes_affichees = { sites: sites.slice(), at: new Date().toISOString() };
  if (!sites.includes('vinted')) { b.accounts = []; b.rows = b.rows.filter((r) => !/^harvest_|^ext_appareil_/.test(r.id)); }
  // L'extension installée À JOUR (la version servie : son manifeste), vue il y a une minute — un client relié vient de l'installer.
  for (const r of b.rows) if (/^ext_appareil_/.test(r.id)) { r.data.ver = VERSION_EXT; r.data.code = VERSION_EXT; r.data.atMs = Date.now() - 60000; }
  if (sites.includes('ebay')) {
    const now = Date.now();
    b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
    b.rows.push({ id: 'ebay_listings', data: { items: copie(S_EBAY.ANNONCES), ack: 'Success', status: 200, complet: true, capturedAt: now - 60e3 } });
    b.rows.push({ id: 'ebay_orders', data: { orders: copie(S_EBAY.COMMANDES), capturedAt: now - 60e3, complet: true, lues: S_EBAY.COMMANDES.length, total: S_EBAY.COMMANDES.length } });
  }
  return b;
}
// Le compte NEUF (compte-neuf.cjs) : seules les lignes de profil, d'appareil et de facturation ; aucun parcours fait.
function baseNeuve(sites) {
  const b = baseReliee(sites);
  // Un client NEUF n'a pas encore installé l'extension : aucune ligne d'appareil (l'étape « extension » la lui propose).
  b.rows = b.rows.filter((r) => /_profile$|_billing$/.test(r.id) || r.id === 'ebay_comptes');
  const m = b.main[0].data;
  for (const k of ['vrm_parcours', 'vrm_configuration', 'vrm_bilan_minute']) delete m[k];
  return b;
}
const remplacerBase = (b, neuve) => { b.main = neuve.main; b.rows = neuve.rows; b.accounts = neuve.accounts; };

// ── La mesure générique d'une étape rendue ──────────────────────────────────────────────────────────────────────────────
async function regard(pg, { connecte = true } = {}) {
  return pg.evaluate((connecte) => {
    const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const main = document.querySelector('.vrm-main') || document.querySelector('main') || document.body;
    // Le texte de l'écran : la colonne principale, ou la page entière quand l'écran vit dans une feuille (Abonnement, portail).
    const texteMain = (main.innerText || '').replace(/\s+/g, ' ').trim();
    const texte = texteMain.length >= 40 ? texteMain : (document.body.innerText || '').replace(/\s+/g, ' ').trim();
    const garde = [...document.querySelectorAll('[data-garde-ecran]')].filter(vis).map((e) => e.getAttribute('data-garde-ecran') + ':' + ((e.querySelector('[data-garde-erreur]') || {}).textContent || '').slice(0, 80));
    const connexion = connecte && [...document.querySelectorAll('[data-connexion], #vrm-cx-password')].some(vis);
    const tab = (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran');
    return { texte: texte.slice(0, 400), longueur: texte.length, garde, connexion, tab, url: location.pathname + location.search, uneErreur: /Une erreur est survenue|Quelque chose s’est mal passé|Something went wrong/i.test(document.body.innerText || '') };
  }, connecte);
}
const barre = (pg) => pg.evaluate(() => {
  const bar = document.querySelector('[data-n-onglets]');
  if (bar && !bar.hidden && bar.getClientRects().length) return { ou: 'bas', ids: [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')), espace: bar.getAttribute('data-barre-espace') || '' };
  // 1512 : la tête de la colonne (navigation-sites C1) — les entrées du niveau 1.
  const col = [...document.querySelectorAll('[data-n1-site], [data-nav-entree]')].filter((x) => x.getClientRects().length);
  return { ou: 'colonne', ids: col.map((x) => x.getAttribute('data-n1-site') || x.getAttribute('data-nav-entree')), espace: '' };
});
// La hauteur RENDUE d'un geste (cible au doigt, 390 tactile).
const hauteur = (pg, sel) => pg.$$eval(sel, (l) => { const v = l.filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); if (!v.length) return null; const r = v[0].getBoundingClientRect(); return Math.round(Math.min(r.height, r.width)); }).catch(() => null);
const attendreSel = (pg, sel, ms = 15000) => pg.waitForSelector(sel, { timeout: ms, state: 'visible' }).then(() => true).catch(() => false);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const aller = (pg, q) => pg.evaluate((d) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: d })), q);
async function capture(pg, offre, vue, etape) {
  if (!SHOTS) return;
  await pg.screenshot({ path: path.join(SHOTS, `${offre}-${vue}-${etape}.png`) }).catch(() => {});
}
// Le jugement commun d'une étape rendue (écran blanc, garde-fou, connexion, erreurs).
function juger(offre, vue, etape, r, erreurs, { connecte = true, min = 40 } = {}) {
  note(offre, etape, vue, r.garde.length === 0 && !r.uneErreur, 'aucun garde-fou « Une erreur »', r.garde.join(' | ') || r.texte.slice(0, 120));
  if (connecte) note(offre, etape, vue, !r.connexion, 'pas renvoyé à l’écran de connexion', r.url);
  note(offre, etape, vue, r.longueur >= min, 'écran non vide', `${r.longueur} signes à ${r.url}`);
  const e = erreurs.splice(0);
  note(offre, etape, vue, e.length === 0, 'aucune erreur de page ni erreur React', e.join(' | '));
}

// ── LE SERVEUR : le monde du paiement, une cliente neuve par (offre × vue) ──────────────────────────────────────────────────
let M, X, compte, R;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
let nPersonne = 0;
function personne() {
  nPersonne++;
  const hex = String(nPersonne).padStart(12, '0');
  const id = `c11e0000-0000-4000-8000-${hex}`;
  const email = `cliente.${nPersonne}@exemple.invalid`;
  const jeton = `eyJhbGciOiJub25lIn0.${b64({ sub: id, email, exp: Math.floor(Date.now() / 1000) + 3600, amr: [{ method: 'password', timestamp: Math.floor(Date.now() / 1000) }] })}.sig`;
  M.users[jeton] = { id, email, created_at: new Date().toISOString() };
  return { id, email, jeton, h: { authorization: 'Bearer ' + jeton } };
}
const routeDe = (qui) => (mode, corps, method) => appeler(compte, { method: method || (corps ? 'POST' : 'GET'), mode, headers: qui.h, corps });

// Brancher l'APP sur la route : chaque appel de l'écran à ces modes part au vrai api/compte.js, AU NOM de la cliente.
const MODES_ROUTE = ['abonnement', 'essai-sans-carte', 'checkout', 'changer-plan', 'permis'];
async function brancher(pg, ctx, qui, journal) {
  const route = routeDe(qui);
  await pg.route(/\/api\/compte\?/, async (r) => {
    const u = new URL(r.request().url());
    const mode = u.searchParams.get('mode');
    if (!MODES_ROUTE.includes(mode)) return r.fallback();
    let corps = null; try { corps = JSON.parse(r.request().postData() || 'null'); } catch (_) { corps = null; }
    const rep = await route(mode, corps, r.request().method());
    journal.push({ mode, code: rep.code, corps: mode === 'abonnement' ? { plan: rep.corps && rep.corps.plan, statut: rep.corps && rep.corps.statut, app: rep.corps && rep.corps.droits && rep.corps.droits.app } : rep.corps });
    return r.fulfill({ status: rep.code || 200, contentType: 'application/json', body: JSON.stringify(rep.corps == null ? {} : rep.corps) });
  });
  // LA PAGE STRIPE, INTERCEPTÉE : la cliente « paie 4242 », le webhook signé part au vrai api/compte.js, puis le retour.
  const payer = async (r) => {
    const id = (/\/pay\/(cs_\d+)/.exec(r.request().url()) || [])[1];
    let retour = '/?tab=settings&vue=abonnement&abonnement=annule';
    try {
      const p = M.payer(id, { empreinte: 'fp_' + qui.id });
      const w = await livrer(compte, M, p.evenements);
      journal.push({ mode: 'stripe-paye', session: id, webhooks: w.map((x) => x.code), sub: p.sub });
      const s = M.stripe.sessions[id];
      const su = new URL(s.f.success_url);
      retour = su.pathname + su.search;
    } catch (e) { journal.push({ mode: 'stripe-refus', erreur: String(e.message || e) }); }
    return r.fulfill({ status: 302, headers: { location: ORIGINE + retour } });
  };
  await pg.route(/^https:\/\/checkout\.stripe\.com\//, payer);
  await ctx.route(/^https:\/\/checkout\.stripe\.com\//, payer);
}

// ── Les juges propres à une offre ─────────────────────────────────────────────────────────────────────────────────────────
// La portée ATTENDUE est la DÉCISION (CLAUDE.md §3 « Offres », 23–24 déc.), écrite ici : la tirer de `porteeApp` rendrait le banc
// incapable d'échouer (une règle cassée se jugerait contre elle-même — prouvé le 24 déc. par mutation).
const porteeAttendue = (o) => o.portee;
const barreAttendue = (o) => ['journee', ...o.sites, 'garage', 'compta'];
// Le Menu : les autres sites, chacun son état (barre-sites §3 : hors offre ouvert ⇒ « offre », fermé ⇒ « bientot »).
const autresAttendus = (o) => TOUS_SITES.filter((s) => !o.sites.includes(s)).map((s) => [s, ['vinted', 'ebay'].includes(s) ? 'offre' : 'bientot']);

// ════════════════════════════════════════════════════════════════════════════
(async () => {
  M = creerMonde({ proprio: '99999999-9999-4999-8999-999999999999' });
  brancherEnv(M, { APP_URL: 'https://vrm.center' });
  X = completerMonde(M);
  global.fetch = M.fetch;
  compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default;
  R = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
  await remplirMentions(RACINE);
  M.stripe.coupons = { vrm_bienvenue_mois: { id: 'vrm_bienvenue_mois', object: 'coupon', percent_off: 10, duration: 'once', duration_in_months: null, valid: true } };

  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const surErreurConsole = (pg, erreurs) => pg.on('console', (m) => { if (m.type() === 'error' && /React|Minified React error|Uncaught|is not defined|Cannot read/i.test(m.text())) erreurs.push('console: ' + m.text().slice(0, 200)); });
  try {
    for (const vue of VUES) {
      const W = Number(vue.replace(/[sc]$/, '')); const sombre = /s$/.test(vue); const tel = W < 600;
      // ── accueil · tarifs · inscr : sans session, une fois par vue, jugés pour chaque offre ──
      {
        const b = baseNeuve(['vinted']);
        const o = await P.ouvrir(nav, { W, sombre, dsf: tel ? 2 : 1, b, url: '/', sansSession: true, api: MS.apiVolume });
        const { pg } = o; surErreurConsole(pg, o.erreurs);
        try {
          const vu = await attendreSel(pg, '[data-accueil]', 30000);
          await pause(1200);
          const r = await regard(pg, { connecte: false });
          const hCta = await hauteur(pg, 'a[href*="inscription"]');
          await capture(pg, 'public', vue, '01-accueil');
          const err = o.erreurs.splice(0);
          for (const of of OFFRES) {
            note(of.id, 'accueil', vue, vu, 'la vitrine est rendue', r.url);
            juger(of.id, vue, 'accueil', r, [...err], { connecte: false });
            if (tel) note(of.id, 'accueil', vue, hCta >= 44, '« Essayer » ≥ 44 px', hCta);
          }
          await pg.goto(ORIGINE + '/tarifs', { waitUntil: 'domcontentloaded' });
          await attendreSel(pg, '[data-offre]', 30000); await pause(1200);
          const rt = await regard(pg, { connecte: false });
          await capture(pg, 'public', vue, '02-tarifs');
          const errT = o.erreurs.splice(0);
          const cartes = await pg.$$eval('[data-offre]', (l) => l.map((c) => { const a = c.matches('[data-offre-cta]') ? c : c.querySelector('[data-offre-cta]'); const r = a && a.getBoundingClientRect();
            return { offre: c.getAttribute('data-offre'), texte: (c.innerText || '').replace(/\s+/g, ' '), href: a ? a.getAttribute('href') : '', h: r ? Math.round(r.height) : 0 }; }));
          for (const of of OFFRES) {
            juger(of.id, vue, 'tarifs', rt, [...errT], { connecte: false });
            const c = cartes.find((x) => x.offre === of.plan);
            note(of.id, 'tarifs', vue, !!c, 'la carte de l’offre est sur /tarifs', cartes.map((x) => x.offre));
            if (!c) continue;
            if (of.prix) note(of.id, 'tarifs', vue, c.texte.includes(of.prix.virgule), `son prix (${of.prix.virgule} €, la source)`, c.texte.slice(0, 160));
            note(of.id, 'tarifs', vue, /inscription/.test(c.href || ''), 'son geste mène à l’inscription', c.href);
            if (of.plan !== 'gratuit') note(of.id, 'tarifs', vue, new RegExp('[?&]offre=' + of.plan + '\\b').test(c.href || ''), 'le choix de l’offre suit l’inscription (retrouvé après le compte créé)', c.href, { constat: true });
            if (tel) note(of.id, 'tarifs', vue, c.h >= 44, 'son geste ≥ 44 px', c.h);
          }
          const href = (cartes.find((x) => x.offre === 'pro') || cartes[0] || {}).href || '/?inscription';
          await pg.goto(ORIGINE + href, { waitUntil: 'domcontentloaded' });
          const form = await attendreSel(pg, '#vrm-cx-password', 30000); await pause(800);
          const ri = await regard(pg, { connecte: false });
          const hV = await hauteur(pg, '[data-auth-valider]');
          await capture(pg, 'public', vue, '03-inscription');
          const errI = o.erreurs.splice(0);
          for (const of of OFFRES) {
            note(of.id, 'inscr', vue, form, 'le formulaire d’inscription s’ouvre', ri.url);
            juger(of.id, vue, 'inscr', ri, [...errI], { connecte: false });
            if (tel) note(of.id, 'inscr', vue, hV >= 44, '« Créer mon compte » ≥ 44 px', hV);
          }
        } catch (e) { for (const of of OFFRES) note(of.id, 'accueil', vue, false, 'sans exception', e.message); }
        await o.ctx.close().catch(() => {});
      }

      // ── connecté : une cliente neuve par offre ──
      for (const of of OFFRES) {
        const qui = personne();
        const route = routeDe(qui);
        const journal = [];
        if (of.sites.includes('vinted')) M.base.vinted.push({ owner: qui.id, vinted_user_id: String(7100000 + nPersonne), login: 'cliente_' + nPersonne });
        const b = baseNeuve(of.sites);
        b.abonnement = async () => (await route('abonnement')).corps;
        const o = await P.ouvrir(nav, { W, sombre, dsf: tel ? 2 : 1, b, url: '/manifest.webmanifest', api: MS.apiVolume });
        const { pg, ctx } = o; surErreurConsole(pg, o.erreurs);
        await brancher(pg, ctx, qui, journal);
        try {
          // ── offre : l'écran Abonnement, ouvert sur SON offre (le geste de chaque proposition de l'app, ouvrirOffres.js) ──
          const a0 = (await route('abonnement')).corps;
          note(of.id, 'offre', vue, a0 && a0.plan === 'gratuit' && a0.actif === false, 'le serveur : compte neuf au Gratuit', a0 && { plan: a0.plan, actif: a0.actif });
          if (of.plan === 'gratuit') {
            await pg.goto(ORIGINE + '/?tab=settings&reglage=abonnement', { waitUntil: 'domcontentloaded' });
            await attendreSel(pg, '[data-abonnement]', 30000); await pause(ATTENTE);
            const r = await regard(pg); juger(of.id, vue, 'offre', r, o.erreurs);
            note(of.id, 'offre', vue, !!(await pg.$('[data-offre="gratuit"]')), 'l’écran des offres montre le Gratuit (son offre actuelle)');
            await capture(pg, of.id, vue, '04-offre');
            sansObjet(of.id, 'essai', 'Gratuit : aucun essai');
            sansObjet(of.id, 'paiement', 'Gratuit : rien à payer');
          } else {
            await pg.goto(ORIGINE + '/manifest.webmanifest');
            await pg.evaluate((c) => { try { sessionStorage.setItem('vrm_offre_demandee', c); } catch (_) {} }, of.plan);
            await pg.goto(ORIGINE + '/?tab=settings&reglage=abonnement', { waitUntil: 'domcontentloaded' });
            const carte = await attendreSel(pg, `[data-offre="${of.plan}"]`, 30000); await pause(ATTENTE);
            const r = await regard(pg); juger(of.id, vue, 'offre', r, o.erreurs);
            note(of.id, 'offre', vue, carte, 'l’écran des offres montre SA carte', r.url);
            // Choisir l'offre (si l'écran ne l'a pas déjà au centre), puis le site.
            const choisir = await pg.$(`[data-forfait-choisir="${of.plan}"]`);
            if (choisir) { await choisir.click().catch(() => {}); await pause(800); }
            if (of.site) {
              const v = pg.locator(`[data-offre="${of.plan}"] [data-version-offre="${of.plan}:${of.site}"]`).first();
              const n = await v.count();
              note(of.id, 'offre', vue, n > 0, `la version ${of.site} se choisit sur la carte`, n);
              if (n) { const coche = await v.getAttribute('data-coche'); if (coche == null) await v.click().catch(() => {}); await pause(600); }
              if (tel && n) { const h = await v.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0); note(of.id, 'offre', vue, h >= 44, `le choix du site ≥ 44 px`, h); }
            }
            const essaiBtn = `[data-offre="${of.plan}"] [data-essai-sans-carte]`;
            const aEssai = await attendreSel(pg, essaiBtn, 8000);
            note(of.id, 'offre', vue, aEssai, '« Essayer 3 jours » est sur SA carte');
            if (tel && aEssai) { const h = await hauteur(pg, essaiBtn); note(of.id, 'offre', vue, h >= 44, '« Essayer 3 jours » ≥ 44 px', h); }
            await capture(pg, of.id, vue, '04-offre');

            // ── essai : son toucher ⇒ la route range l'essai ⇒ l'écran relit l'abonnement ──
            if (aEssai) {
              const avant = journal.length;
              await pg.click(essaiBtn).catch(() => {});
              await pause(ATTENTE);
              const appel = journal.slice(avant).find((x) => x.mode === 'essai-sans-carte');
              note(of.id, 'essai', vue, appel && appel.code === 200 && appel.corps && appel.corps.ok, 'la route a rangé l’essai (200)', appel || journal.slice(avant));
              const e = X.essais[qui.id];
              note(of.id, 'essai', vue, !!e && e.plan === of.plan && (of.site ? e.plateforme === of.site : true), `l’essai est celui de l’offre (${of.plan}${of.site ? ' · ' + of.site : ''})`, e);
              const a1 = (await route('abonnement')).corps;
              note(of.id, 'essai', vue, a1 && a1.plan === of.plan && a1.droits && a1.droits.app === porteeAttendue(of), `le serveur : plan ${of.plan}, app « ${porteeAttendue(of)} »`, a1 && { plan: a1.plan, app: a1.droits && a1.droits.app, essai: a1.essaiServeur });
              const r2 = await regard(pg); juger(of.id, vue, 'essai', r2, o.erreurs);
              await capture(pg, of.id, vue, '05-essai');
            } else note(of.id, 'essai', vue, false, 'essai joué', 'bouton absent');

            // ── paiement : CGV, « S'abonner », la page Stripe interceptée, le webhook, le retour ──
            await pg.goto(ORIGINE + '/?tab=settings&reglage=abonnement', { waitUntil: 'domcontentloaded' });
            await pg.evaluate((c) => { try { sessionStorage.setItem('vrm_offre_demandee', c); } catch (_) {} }, of.plan);
            await attendreSel(pg, '[data-abonnement]', 30000); await pause(ATTENTE);
            let parEcran = false;
            const ch2 = await pg.$(`[data-forfait-choisir="${of.plan}"]`); if (ch2) { await ch2.click().catch(() => {}); await pause(800); }
            if (of.site) { const v = pg.locator(`[data-offre="${of.plan}"] [data-version-offre="${of.plan}:${of.site}"]`).first(); if (await v.count() && (await v.getAttribute('data-coche')) == null) { await v.click().catch(() => {}); await pause(500); } }
            const cases = pg.locator(`[data-offre="${of.plan}"] [data-case-cgv] input, [data-offre="${of.plan}"] [data-case-acces-immediat] input, [data-offre="${of.plan}"] [data-case-risques] input`);
            const nCases = await cases.count();
            if (nCases >= 2) {
              if (tel) { const hc = await pg.$$eval(`[data-offre="${of.plan}"] [data-case-cgv], [data-offre="${of.plan}"] [data-case-acces-immediat]`, (l) => l.map((e) => Math.round(e.getBoundingClientRect().height))); note(of.id, 'paiement', vue, hc.every((h) => h >= 44), 'les deux cases des CGV ≥ 44 px au doigt', hc); }
              for (let i = 0; i < nCases; i++) await cases.nth(i).check({ force: true }).catch(() => {});
              const sab = pg.locator(`[data-offre="${of.plan}"] [data-sabonner]`).first();
              if (await sab.count()) {
                if (tel) { const h = await sab.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0); note(of.id, 'paiement', vue, h >= 44, '« S’abonner » ≥ 44 px', h); }
                const avant = journal.length;
                await Promise.all([pg.waitForURL(/abonnement=merci/, { timeout: 25000 }).catch(() => {}), sab.click().catch(() => {})]);
                parEcran = journal.slice(avant).some((x) => x.mode === 'checkout');
                const ck = journal.slice(avant).find((x) => x.mode === 'checkout');
                note(of.id, 'paiement', vue, ck && ck.code === 200 && /checkout\.stripe\.com/.test((ck.corps && ck.corps.url) || ''), 'la route ouvre la session Stripe (200)', ck || journal.slice(avant).map((x) => x.mode));
                const paye = journal.slice(avant).find((x) => x.mode === 'stripe-paye');
                note(of.id, 'paiement', vue, paye && paye.webhooks.every((c) => c === 200), 'payé (4242), le webhook signé est accepté (200)', paye || journal.slice(avant));
                note(of.id, 'paiement', vue, /abonnement=merci/.test(pg.url()), 'le retour de Stripe ramène sur l’abonnement (« merci »)', pg.url());
              }
            }
            if (!parEcran) note(of.id, 'paiement', vue, false, '« S’abonner » joué depuis l’écran', `cases ${nCases}, bouton ${await pg.locator(`[data-offre="${of.plan}"] [data-sabonner]`).count()}`);
            await pause(ATTENTE);
            const a2 = (await route('abonnement')).corps;
            note(of.id, 'paiement', vue, a2 && a2.statut === 'active' && a2.plan === of.plan && a2.droits && a2.droits.app === porteeAttendue(of), `le serveur : abonné (actif), plan ${of.plan}`, a2 && { statut: a2.statut, plan: a2.plan, app: a2.droits && a2.droits.app });
            const r3 = await regard(pg); juger(of.id, vue, 'paiement', r3, o.erreurs);
            const dit = await pg.$('[data-abonnement="actif"], [data-abonnement-etat="actif"], [data-abonnement-etat="abonne"]');
            note(of.id, 'paiement', vue, !!dit, 'l’écran dit « Abonné »', await pg.$$eval('[data-abonnement]', (l) => l.map((e) => e.getAttribute('data-abonnement') + '/' + e.getAttribute('data-abonnement-etat'))).catch(() => []));
            await capture(pg, of.id, vue, '06-paiement');
          }

          // ── demarrage : le premier démarrage du compte NEUF ──
          await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {}); await pause(ATTENTE + 1500);
          const rd = await regard(pg); juger(of.id, vue, 'demarrage', rd, o.erreurs, { min: 20 });
          const portee = porteeAttendue(of);
          if (portee === 'extension') note(of.id, 'demarrage', vue, !!(await pg.$('[data-offre-app-ferme]')), '9,99 € Vinted : la carte « Ton VRM est dans l’extension »');
          else {
            const neuf = await pg.$('[data-v4-rien-lu], [data-pps-accueil], [data-parcours-nouveau], [data-pe-essai], [data-eg-jamais-lu]');
            const zero = /\b0,00 €/.test(rd.texte);
            note(of.id, 'demarrage', vue, !!neuf || portee === 'ebay', 'compte neuf : « rien lu » ou Premiers pas (jamais un 0 qui veut dire « pas su »)', rd.texte.slice(0, 160));
            note(of.id, 'demarrage', vue, !zero, 'aucun « 0,00 € » sur un compte neuf', rd.texte.slice(0, 160));
          }
          const bd = await barre(pg);
          if (tel) note(of.id, 'demarrage', vue, bd.ou === 'bas' && bd.ids.length >= 2, 'la barre du bas est là', bd);
          await capture(pg, of.id, vue, '07-demarrage');

          // ── extension : la page de l'extension propose le paquet ──
          if (!of.sites.includes('vinted')) sansObjet(of.id, 'extension', 'eBay seul : sans extension');
          else {
            await aller(pg, '?tab=extension'); await pause(ATTENTE);
            const re = await regard(pg); juger(of.id, vue, 'extension', re, o.erreurs, { min: 20 });
            const lien = await pg.$$eval('a[href*="VRM-extension"], a[href*="chromewebstore.google.com"], a[href*="VRM-Orion"], [data-ext-boutique]', (l) => l.filter((e) => e.getClientRects().length).map((e) => ({ href: e.getAttribute('href'), h: Math.round(e.getBoundingClientRect().height) })));
            const ile = await pg.$('[data-ile-offre-app]');
            note(of.id, 'extension', vue, re.tab === 'extension' && !ile, 'la page de l’extension s’ouvre (jamais l’île)', { tab: re.tab, ile: !!ile, url: re.url });
            // Le bouton plein « Installer » (data-ext-plein) télécharge le paquet : son toucher est joué, le téléchargement attendu.
            let telecharge = '';
            const plein = await pg.$('[data-ext-plein="installer"]');
            if (!lien.length && plein && !tel) {
              const dl = pg.waitForEvent('download', { timeout: 8000 }).then((d) => d.url()).catch(() => '');
              await plein.click().catch(() => {});
              telecharge = await dl;
            }
            const hPlein = plein ? await plein.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0) : 0;
            note(of.id, 'extension', vue, lien.length > 0 || /VRM-extension[^/]*\.zip|chromewebstore/.test(telecharge) || (tel && (plein || /ordinateur|Orion|iPhone/i.test(re.texte))), 'le paquet est proposé (« Installer » télécharge le zip, ou le Web Store ; au téléphone, le chemin dit)', { lien, telecharge, plein: !!plein, texte: re.texte.slice(0, 120) });
            if (tel && (lien.length || plein)) note(of.id, 'extension', vue, (lien.length ? lien[0].h : hPlein) >= 44, 'le geste « Installer » ≥ 44 px', lien.length ? lien[0].h : hPlein);
            await capture(pg, of.id, vue, '08-extension');
          }

          // ── relie : un compte relié (lignes inventées), rechargé ──
          remplacerBase(b, baseReliee(of.sites));
          await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {}); await pause(ATTENTE + 1500);
          const rr = await regard(pg); juger(of.id, vue, 'relie', rr, o.erreurs, { min: 20 });
          const br = await barre(pg);
          if (tel) {
            note(of.id, 'relie', vue, JSON.stringify(br.ids) === JSON.stringify(barreAttendue(of)), `la barre = ${barreAttendue(of).join(' · ')}`, br.ids);
            const hb = await hauteur(pg, '[data-n-onglets] .n-onglet');
            note(of.id, 'relie', vue, hb >= 44, 'les onglets de la barre ≥ 44 px', hb);
          } else note(of.id, 'relie', vue, of.sites.every((s) => br.ids.includes(s)) && !TOUS_SITES.filter((s) => !of.sites.includes(s)).some((s) => br.ids.includes(s)), `la colonne porte ${of.sites.join(' + ')} et aucun autre site`, br);
          await capture(pg, of.id, vue, '09-relie');
          // Toucher SON site.
          const site = of.sites[0];
          const sel = tel ? `[data-n-onglets] [data-n-onglet="${site}"]` : `[data-n1-site="${site}"], [data-nav-entree="${site}"]`;
          const aSite = await pg.$(sel);
          if (aSite) {
            await aSite.click().catch(() => {}); await pause(2000);
            const rs = await regard(pg); juger(of.id, vue, 'relie', rs, o.erreurs, { min: 20 });
            const ile = await pg.$('[data-ile-offre-app]');
            if (portee === 'extension') note(of.id, 'relie', vue, !!ile, `toucher ${site} : l’île « Passer à 19,99 € »`);
            else { const be = await barre(pg); note(of.id, 'relie', vue, !ile && (tel ? be.espace === site || (be.ids || []).includes('annonces') : true), `toucher ${site} : son espace s’ouvre, aucune île`, { ile: !!ile, barre: be }); }
            await capture(pg, of.id, vue, '10-site');
          } else note(of.id, 'relie', vue, false, `l’onglet ${site} se touche`, br.ids);

          // ── annonces : selon l'offre ──
          await pg.goto(ORIGINE + `/?tab=annonces&site=${site}`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {}); await pause(ATTENTE);
          await pg.waitForFunction(() => /\d,\d\d\s?€/.test((document.querySelector('.vrm-main') || document.body).innerText) || document.querySelector('[data-offre-app-ferme], [data-apercu], [data-ile-offre-app]'), null, { timeout: 30000 }).catch(() => {});
          await pause(800);
          const ra = await regard(pg); juger(of.id, vue, 'annonces', ra, o.erreurs, { min: 20 });
          const ap = await pg.evaluate(() => {
            const r = document.querySelector('[data-apercu]');
            const fl = [...document.querySelectorAll('[data-apercu-floute]')];
            const rangees = [...document.querySelectorAll('[data-apercu-liste][data-apercu-rang]')];
            return { apercu: !!r, floutes: fl.length, nettes: rangees.filter((e) => !e.closest('[data-apercu-floute]')).length, rangees: rangees.length,
              inertes: fl.every((e) => e.hasAttribute('inert') && e.getAttribute('aria-hidden') === 'true'), carte: !!document.querySelector('[data-carte-apercu]'),
              ferme: !!document.querySelector('[data-offre-app-ferme]'), iles: document.querySelectorAll('[data-ile-offre-app]').length,
              ileTexte: (document.querySelector('[data-ile-offre-app]') || {}).innerText || '' };
          });
          if (portee === 'extension') note(of.id, 'annonces', vue, ap.ferme && !ap.apercu && /19,99/.test(ap.ileTexte + ' ' + ra.texte), '9,99 € Vinted : l’écran reste fermé (carte), l’offre 19,99 € proposée', ap);
          // Gratuit compris : ses annonces sont du DÉTAIL, nettes (src/abonnement/offresApp.js `ECRANS_DETAIL_GRATUIT`, CLAUDE.md §3 « Offres »).
          else note(of.id, 'annonces', vue, !ap.apercu && !ap.ferme && ap.iles === 0 && /\d,\d\d\s?€/.test(ra.texte), 'ses annonces sont nettes, prix lisibles (ni flou, ni carte, ni île)', { ...ap, texte: ra.texte.slice(0, 120) });
          await capture(pg, of.id, vue, '11-annonces');

          // ── menu : les autres sites ──
          await pg.goto(ORIGINE + '/?tab=menu', { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {}); await pause(ATTENTE);
          const rm = await regard(pg); juger(of.id, vue, 'menu', rm, o.erreurs, { min: 20 });
          const autres = await pg.$$eval('[data-site-floute]', (l) => l.filter((e) => e.getClientRects().length).map((e) => [(e.getAttribute('data-n-plus-entree') || '').replace(/^(bientot|offre)-/, ''), e.getAttribute('data-site-floute'), Math.round(e.getBoundingClientRect().height)]));
          for (const [s, etat] of autresAttendus(of)) {
            const t = autres.find((x) => x[0] === s);
            note(of.id, 'menu', vue, !!t && t[1] === etat, `${s} : « ${etat === 'offre' ? 'offre supérieure' : 'Arrive bientôt'} », flouté`, autres);
          }
          note(of.id, 'menu', vue, !autres.some((x) => of.sites.includes(x[0])), 'aucun site de SON offre n’est flouté', autres);
          if (tel && autres.length) note(of.id, 'menu', vue, autres.every((x) => x[2] >= 44), 'les tuiles des sites floutés ≥ 44 px', autres.map((x) => x[2]));
          await capture(pg, of.id, vue, '12-menu');

          // ── montee : un écran hors offre ──
          if (portee === 'extension' || portee === 'ebay') {
            const cible = portee === 'extension' ? '?tab=garage' : '?tab=automatismes';
            await aller(pg, '?tab=journee'); await pause(1200);
            await aller(pg, cible); await pause(2500);
            const iles = await pg.$$eval('[data-ile-offre-app]', (l) => l.map((e) => (e.innerText || '').replace(/\s+/g, ' ')));
            note(of.id, 'montee', vue, iles.length === 1 && /19,99/.test(iles[0]), `${cible} hors offre : UNE île « Passer à 19,99 € »`, iles);
            if (tel && iles.length) { const h = await hauteur(pg, '[data-ile-offre-app]'); note(of.id, 'montee', vue, h >= 44, 'l’île ≥ 44 px', h); }
            await capture(pg, of.id, vue, '13-montee');
            if (iles.length) {
              await pg.click('[data-ile-offre-app]').catch(() => {});
              const ab = await attendreSel(pg, '[data-abonnement]', 15000);
              note(of.id, 'montee', vue, ab, 'son toucher ouvre l’écran des offres');
            }
            // Ce qui reste OUVERT à 9,99 € (plan-regle.js `ECRANS_APP_EXTENSION` / `ECRANS_APP_EBAY`) : jamais l'île.
            for (const t of (portee === 'extension' ? ['adistance', 'parrainage', 'connexions'] : ['parrainage', 'vintedaccounts'])) {
              if (!R.ecranAppOuvert(portee, t)) continue;
              await aller(pg, '?tab=journee'); await pause(800);
              await pg.evaluate(() => document.querySelectorAll('[data-ile-offre-app]').forEach((e) => e.remove())).catch(() => {});
              await aller(pg, '?tab=' + t); await pause(2500);
              const x = await pg.evaluate(() => ({ tab: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran'), iles: document.querySelectorAll('[data-ile-offre-app]').length, ferme: !!document.querySelector('[data-offre-app-ferme]') }));
              note(of.id, 'montee', vue, x.iles === 0 && !x.ferme, `${t} (compris à 9,99 €) : ouvert, aucune île`, x);
            }
            const rmo = await regard(pg); juger(of.id, vue, 'montee', rmo, o.erreurs, { min: 20 });
          } else if (portee === 'complete' && of.plan === 'pro') {
            const autre = autresAttendus(of).find((x) => x[1] === 'offre');
            const t = autre && await pg.$(`[data-site-offre="${autre[0]}"]`);
            if (t) {
              await t.click().catch(() => {}); await pause(1500);
              const f = await pg.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], [data-montee-site]')].filter((e) => e.getClientRects().length); return d.map((e) => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 200)); });
              note(of.id, 'montee', vue, f.some((x) => /24,99/.test(x)), `${autre[0]} (hors offre) : la feuille propose 24,99 €`, f);
              await capture(pg, of.id, vue, '13-montee');
            } else note(of.id, 'montee', vue, false, 'la tuile du site hors offre se touche', autresAttendus(of));
            const rmo = await regard(pg); juger(of.id, vue, 'montee', rmo, o.erreurs, { min: 20 });
          } else if (portee === 'complete') {
            for (const t of ['garage', 'compta']) {
              await aller(pg, '?tab=' + t); await pause(2000);
              const x = await pg.evaluate(() => ({ iles: document.querySelectorAll('[data-ile-offre-app]').length, ferme: !!document.querySelector('[data-offre-app-ferme], [data-apercu]') }));
              note(of.id, 'montee', vue, x.iles === 0 && !x.ferme, `${t} : ouvert, aucune île (tout est compris)`, x);
            }
            const rmo = await regard(pg); juger(of.id, vue, 'montee', rmo, o.erreurs, { min: 20 });
            await capture(pg, of.id, vue, '13-montee');
          } else {
            // Gratuit : le Stock (hors offre) en aperçu ou fermé, une offre proposée ; Argent : aucune somme réelle (faux gabarit).
            await aller(pg, '?tab=garage'); await pause(3000);
            const st = await pg.evaluate(() => { const fl = [...document.querySelectorAll('[data-apercu-floute]')]; const rang = [...document.querySelectorAll('[data-apercu-liste][data-apercu-rang]')];
              return { apercu: !!document.querySelector('[data-apercu]'), ferme: !!document.querySelector('[data-stock-ferme], [data-calculs-ferme], [data-carte-apercu]'), nettes: rang.filter((e) => !e.closest('[data-apercu-floute]')).length, inertes: fl.every((e) => e.hasAttribute('inert')), offre: /19,99|9,99|Tout VRM/.test(document.body.innerText) }; });
            note(of.id, 'montee', vue, (st.apercu || st.ferme) && st.nettes === 0 && st.inertes && st.offre, 'Stock (hors offre) : flouté ou fermé, aucune ligne nette, une offre proposée', st);
            await capture(pg, of.id, vue, '13-montee-stock');
            await aller(pg, '?tab=compta'); await pause(2500);
            const x = await pg.evaluate(() => ({ ferme: document.querySelectorAll('[data-calculs-ferme], [data-calculs-ferme-offre], [data-chiffre-ferme], [data-carte-apercu], [data-apercu], .vrm-chiffre-ferme').length, offre: /Tout VRM|19,99/.test(document.body.innerText) }));
            note(of.id, 'montee', vue, x.ferme > 0 && x.offre, 'Argent : les sommes fermées (faux gabarit), Tout VRM proposé', x);
            const rmo = await regard(pg); juger(of.id, vue, 'montee', rmo, o.erreurs, { min: 20 });
            await capture(pg, of.id, vue, '13-montee');
          }
        } catch (e) { note(of.id, 'demarrage', vue, false, 'sans exception', String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); }
        if (process.env.JOURNAL === '1') console.log('   journal', of.id, vue, JSON.stringify(journal).slice(0, 1500));
        await ctx.close().catch(() => {});
      }
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  // ── Le tableau final ──
  console.log('\n══ TABLEAU · offre × étape (une case = toutes les vues : ' + VUES.join(', ') + ')');
  const larg = Math.max(...OFFRES.map((o) => o.id.length), 6);
  console.log('offre'.padEnd(larg) + ' │ ' + ETAPES.map((e) => e.slice(0, 9).padEnd(9)).join(' '));
  for (const of of OFFRES) {
    const t = tableau[of.id] || {};
    console.log(of.id.padEnd(larg) + ' │ ' + ETAPES.map((e) => { const c = t[e]; return (c ? (c.sansObjet && !c.n ? ' —' : !c.ok ? ' ❌' : c.constats.length ? ' ⚠️' : ' ✅') : ' ·').padEnd(9); }).join(' '));
  }
  console.log('\nRaisons des rouges :');
  for (const of of OFFRES) for (const e of ETAPES) { const c = (tableau[of.id] || {})[e]; if (c && !c.ok) console.log(`  ${of.id} · ${e} : ${c.raisons.slice(0, 3).join(' ‖ ')}${c.raisons.length > 3 ? ` (+${c.raisons.length - 3})` : ''}`); }
  console.log('\nConstats (⚠️, non bloquants — décisions à prendre) :');
  const vus = new Set();
  for (const of of OFFRES) for (const e of ETAPES) { const c = (tableau[of.id] || {})[e]; for (const k of (c && c.constats) || []) { const cle = e + k; if (vus.has(cle)) continue; vus.add(cle); console.log(`  ${e} : ${k}`); } }
  if (process.env.SORTIE_JSON) fs.writeFileSync(process.env.SORTIE_JSON, JSON.stringify(tableau, null, 1));
  console.log(ko ? `\n❌ parcours-client : ${ko} en échec, ${ok} vert(s).` : `\n✅ parcours-client : ${ok} verts.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
