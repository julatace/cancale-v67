require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ABONNEMENT PROPRE » (8 nov.) — la page Abonnement, la ligne de la
//  coque et la lecture seule, RENDUES, avec un faux serveur (aucun Stripe réel).
//    · essai J-5 : la page dit « Encore 5 jours », la coque se tait ;
//    · essai J-3 et J-1 : une ligne discrète dans la coque (« dans 3 jours »,
//      « demain »), qui ouvre l'abonnement et se ferme pour la journée ;
//    · sans abonnement — ⚠️ 21 déc. (Julien : « tout sera flouté, quoi. Ça montrera
//      pas les vraies informations », remplace l'extrait du 8 nov.) : sur Ventes,
//      Achats, Annonces, Argent (données du mode exemple), AUCUNE ligne nette (les
//      3 premières non plus), aucun chiffre ni donnée de l'exemple lisible (titre,
//      pseudo, code de retrait, point relais), le flou `inert` et `aria-hidden`, ni sélectionnable ; une carte nette « Ton
//      abonnement a pris fin » ; tout clic dans l'écran est arrêté ; AUCUNE
//      écriture n’atteint la base ; la sauvegarde complète est fermée (l’export de ses données reste ouvert) ;
//    · expiré sans la 027 : l'ancienne porte (jamais une app vide) ;
//    · actif · résilié · impayé · Stripe absent : chacun son état, aucun
//      bouton qui mènerait nulle part quand Stripe n'est pas branché ;
//    · le parrainage : le lien et « 2 inscrits, 1 a payé » — des nombres ;
//    · 390 px tactile et 1512 px, clair et sombre : rien ne déborde.
//    · (2 janv. 2027) ce qui s'ouvre PAR-DESSUS l'écran (recherche, notifications, feuilles) suit la même règle.
//  BANC_SEUL=<morceaux séparés par des virgules> (chacun en quelques minutes) : forfait · proposer · essai · ventes · achats · annonces ·
//    dashboard · journee · parametres · couches · nettes · etats · neuf · parrainage ; vide = tout. Un nom inconnu est un rouge.
//  Aucune fixture : tout est inventé ici (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const PX = require('./_prix-offres.cjs');   // (20 déc.) les prix des offres, lus de la source unique (api/_lib/plan-offres.js)
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4541;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-abonnement-propre');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const SESSION_BANC = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'vendeuse@exemple.test' } };
const J = 864e5;
const finDans = (j) => new Date(Date.now() + j * J - 3600e3).toISOString();
const PRIX = { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month' };
const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: PRIX, prixConforme: true, prixStripe: null, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, actif: false, acces: true, lecture: true, lectureSeule: false, mentionsCompletes: true, essaiDispo: false, essaiJours: PX.ESSAI_JOURS, prixAbonnement: null };
const ABO = { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month', texte: PX.PRO.texte };
const essai = (j, extra = {}) => ({ ...base, statut: 'trialing', finPeriode: finDans(j), finEssai: finDans(j), peutGerer: true, actif: true, prixAbonnement: ABO, ...extra });
const OUVERTES = { extension: { ouvert: true }, pro: { ouvert: true }, illimite: { ouvert: true } };
const ETATS = {
  essai5: essai(5), essai3: essai(3), essai1: essai(1), essai1Resilie: essai(1, { annuleFinPeriode: true }),
  actif: { ...base, statut: 'active', finPeriode: finDans(20), peutGerer: true, actif: true, prixAbonnement: ABO },
  resilie: { ...base, statut: 'active', finPeriode: finDans(20), annuleFinPeriode: true, peutGerer: true, actif: true, prixAbonnement: ABO },
  impaye: { ...base, statut: 'past_due', peutGerer: true, actif: true },
  // (2 janv. 2027) La forme que le serveur rend VRAIMENT (api/compte.js : `plan` 'gratuit', `planAncien`, `finAncien`) : sans `plan`, l'app
  // disait « offre pas lue » et Argent ne montait rien. La fin est loin avant les données de l'exemple : aucune ligne « d'avant la fin ».
  expire: { ...base, statut: 'canceled', peutGerer: true, acces: false, lecture: true, lectureSeule: true, plan: 'gratuit', planAncien: 'pro', finAncien: new Date(Date.now() - 400 * J).toISOString() },
  impayeFini: { ...base, statut: 'past_due', peutGerer: true, acces: false, lecture: true, lectureSeule: true, plan: 'pro' },
  expireSans027: { ...base, statut: 'canceled', peutGerer: true, acces: false, lecture: false },
  // (23 déc., Julien, remplace l'aperçu du 21 pour ces deux offres) Le Gratuit jamais abonné : le DÉTAIL est net, toute SOMME fermée.
  gratuit: { ...base, acces: false, lecture: true, statut: null, plan: 'gratuit', essaiDispo: true, finAncien: null },
  // (24 déc., Julien : « 9,99 € = l'extension seule ») Starter Vinted, payé : Ventes n'est pas monté dans l'app.
  starter: { ...base, statut: 'active', actif: true, plan: 'extension', plateformeSolo: { id: 'vinted' }, peutGerer: true, finPeriode: finDans(20), prixAbonnement: ABO },
  stripeAbsent: { ...base, configure: false, modeTest: null, prix: null, prixConforme: null, obligatoire: false },
};
const FACTURES = { ok: true, carte: { marque: 'visa', fin: '4242', mois: 12, annee: 2027 }, factures: [{ id: 'in_1', numero: 'VRM-0001', date: '2026-10-04T10:00:00.000Z', montant: PX.PRO.montant, devise: 'eur', statut: 'paid', pdf: 'https://pay.stripe.com/invoice/x/in_1/pdf', page: null }] };
const PARRAIN = { ok: true, installe: true, ouvert: true, code: 'K7MQ4RZP', suivi: { inscrits: 2, payes: 1, moisOfferts: 1, enAttente: 0 }, filleul: { parraine: false, moisOffert: false } };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 160)); } };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// Les données inventées du mode exemple (src/exempleDonnees.js), servies par
// la MÊME règle de table que lui (src/exempleBase.js) : des listes à plus de
// 3 lignes, à la vraie forme, pour juger l'aperçu.
const EX = {};
// `plus` : une vente À ENVOYER de plus (voir plus bas) ; sans lui, l'exemple tel quel (Ventes au téléphone : « À envoyer · 3 »
// et « En route · 1 », deux groupes de moins de 4 lignes — le cas où l'aperçu n'avait AUCUNE ligne nette, 21 déc.).
async function exemple(plus = false) {
  if (EX[plus]) return EX[plus];
  const d = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleDonnees.js'));
  const b = await import('file://' + path.join(__dirname, '..', '..', 'src', 'exempleBase.js'));
  const jeu = d.jeuExemple(Date.now());
  // (21 déc.) À l'ordinateur, Ventes montre « À envoyer » seul (le tableau de travail) : l'exemple n'y a que 3 ventes,
  // aucune 4e ligne à flouter — l'extrait ne pouvait pas s'y juger. Une vente Vinted À ENVOYER de plus, inventée ici, à la
  // forme exacte de celles de l'exemple (copie de la première, autre identité) ; le mode exemple de l'app n'est pas touché.
  if (plus) {
    const v2 = jeu.lignes.find((l) => l.id === 'harvest_222_orders_sold');
    const v1 = jeu.lignes.find((l) => l.id === 'harvest_111_orders_sold');
    const modele = v1.data.payload.my_orders.find((o) => o.transaction_user_status === 'needs_action');
    v2.data.payload.my_orders.unshift({ ...modele, transaction_id: 62009, title: 'Asics Gel-Lyte III taille 43', price: { amount: '70', currency_code: 'EUR' }, date: new Date(Date.now() - 5 * 3600e3).toISOString() });
  }
  EX[plus] = { uid: d.UID_EXEMPLE, servir: b.servirTable, base: { lignes: jeu.lignes }, comptes: { lignes: jeu.comptes } };
  return EX[plus];
}
// (12 nov.) `nouveau` : un compte NEUF (« Tu vends quoi ? » pas encore fait). Depuis le 9-11 nov., ce compte
// voit d'abord Ma configuration puis le parcours d'arrivée en plein écran : les essais d'un vendeur EN COURS
// d'abonnement (J-5, J-3, J-1, résilier…) sont joués par un vendeur qui a déjà fait sa configuration (la forme
// réelle d'un abonné depuis plusieurs jours) ; le compte neuf a son propre essai (« le compte neuf voit l'offre »).
async function ouvrir(nav, { abo, tab = 'settings', largeur = 1512, sombre = false, vue = 'abonnement', parrain = PARRAIN, donnees = false, nouveau = false, video = null }) {
  const ex = donnees ? await exemple(donnees === 'plus') : null;
  const SESSION = ex ? { ...SESSION_BANC, user: { ...SESSION_BANC.user, id: ex.uid } } : SESSION_BANC;
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: video ? { width: video.w, height: video.h } : { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', ...(video ? { recordVideo: { dir: video.dir, size: { width: video.w, height: video.h } } } : {}) });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, vue, sombre, nouveau }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); if (vue) localStorage.setItem('vrm_reglages_vue', vue); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); if (nouveau) { localStorage.setItem('vrm_banc_bienvenue', '1'); if (/"banc"/.test(localStorage.getItem('vrm_bienvenue_vue') || '')) localStorage.removeItem('vrm_bienvenue_vue'); } if (!nouveau) { localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); localStorage.setItem('vrm_parcours_plus_tard', (() => { const t = new Date().toISOString(); return JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t }); })()); } } catch (_) {} }, { s: SESSION, vue, sombre, nouveau });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  const rest = { lectures: 0, ecritures: 0, origine: '' };
  await pg.route('**/rest/v1/**', (r) => {
    const u = r.request().url(), m = r.request().method();
    if (!rest.origine) rest.origine = new URL(u).origin;
    if (m === 'GET') rest.lectures++; else if (!/\/rpc\//.test(u)) rest.ecritures++;
    if (ex && !/\/rpc\//.test(u)) {
      const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
      const t = table === 'app_data' ? ex.base : table === 'vinted_accounts' ? ex.comptes : { lignes: [] };
      const x = ex.servir(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.uid });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
    }
    if (/select=owner/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    // (12 nov.) Une écriture (POST/PATCH) est ACCEPTÉE et rendue telle quelle, comme PostgREST avec
    // `return=representation` : sans ça, « Plus tard » de Ma configuration attendait sa confirmation sans fin
    // (le compte neuf restait devant « Enregistrement… »). Aucune écriture n'est gardée : rien n'est relu.
    if (m !== 'GET' && !/\/rpc\//.test(u)) {
      let rows = []; try { const b = JSON.parse(r.request().postData() || '[]'); rows = Array.isArray(b) ? b : [{ id: (/id=eq\.([^&]+)/.exec(u) || [])[1] || 'main', ...b }]; } catch (_) {}
      return r.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: JSON.stringify(rows) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
  });
  const appels = [];
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) });
    if (nouveau && /mode=proprietaire/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"proprietaire":false}' });   // (2 janv.) sans elle : « pas su », et l'arrivée ne s'ouvre jamais
    if (nouveau && /\/api\/ebay/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"connecte":false,"comptes":[]}' });
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FACTURES) });
    if (/mode=parrainage/.test(u)) { appels.push({ mode: 'parrainage', m: r.request().method(), corps: r.request().postData() || '' }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(parrain) }); }
    if (/mode=essai/.test(u)) { appels.push({ mode: 'essai' }); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); }
    if (/mode=(checkout|portail)/.test(u)) { appels.push({ mode: /checkout/.test(u) ? 'checkout' : 'portail' }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: 'https://billing.stripe.com/p/session/banc' }) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  // (4 déc., A4) Depuis le 15 nov., Paramètres est rangé en catégories : `vrm_reglages_vue` n'est plus lu ; la page Abonnement
  // s'ouvre par SON lien (`?tab=settings&reglage=abonnement`, src/parametres/categories.js LIENS_PROFONDS).
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' && vue === 'abonnement' ? '&vue=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3800);
  // (12 nov.) Machine lente : la page Abonnement peut encore dire « Je regarde… » à 3,8 s — on attend
  // qu'elle ait LU son état (10 s au plus), jamais un délai de plus à l'aveugle.
  await pg.waitForFunction(() => { const w = document.querySelector('[data-abonnement]'); return !w || w.getAttribute('data-abonnement') !== 'chargement'; }, null, { timeout: 10000 }).catch(() => {});
  // (20 déc.) …et qu'elle ait ÉCRIT son texte (ses boutons), pas seulement posé son état.
  if (tab === 'settings' && vue === 'abonnement') await pg.waitForFunction(() => { const w = document.querySelector('[data-abonnement]'); return !w || [...w.querySelectorAll('button')].some((b) => (b.innerText || '').trim().length > 2); }, null, { timeout: 10000 }).catch(() => {});
  return { ctx, pg, erreurs, appels, rest };
}
// (21 déc.) Les données inventées de l'exemple qui ne doivent JAMAIS se lire en aperçu : titres d'articles (et leur début,
// avant la taille : « Nike Air Max »), pseudos, codes de retrait, n° de suivi, points relais, messages.
const CLES_SECRETES = new Set(['title', 'login', 'code', 'lieu', 'description', 'suivi', 'modele', 'name', 'account']);
function secretsDe(ex) {
  const out = new Set();
  const ajoute = (v) => { const t = String(v || '').trim(); if (t.length >= 5 && !/^(France|Vinted|vinted)$/.test(t)) out.add(t); };
  const marche = (o, cle) => {
    if (o == null) return;
    if (Array.isArray(o)) { o.forEach((x) => marche(x, cle)); return; }
    if (typeof o === 'object') { for (const [k, v] of Object.entries(o)) marche(v, k); return; }
    if (typeof o !== 'string' || !CLES_SECRETES.has(cle)) return;
    ajoute(o);
    if (cle === 'title') ajoute(o.split(/\d/)[0].replace(/\s+(taille)?\s*$/, ''));
    if (cle === 'lieu') o.split(/[\n,]/).forEach(ajoute);
  };
  for (const l of ex.base.lignes) marche(l.data, '');
  return [...out];
}
// (2 janv. 2027, décision de Julien : « une ligne ») Au téléphone le bandeau d'essai tient sur une ligne ; la TOUCHER rend la phrase entière
// (date, prix, rien de prélevé). `t` est la phrase après ce toucher, refermée ensuite ; `court` : la ligne seule, avant.
const lirePage = (pg) => pg.evaluate(async () => {
  const court = [...document.querySelectorAll('[data-bandeau-abonnement] [data-essai-court]')].find((x) => x.offsetParent) || null, avant = court ? court.closest('[data-bandeau-abonnement]').innerText : null;
  if (court) { court.click(); await new Promise((r) => setTimeout(r, 120)); }
  const w = document.querySelector('[data-abonnement]');
  const b = document.querySelector('[data-bandeau-abonnement]');
  const lu = {
    etat: w && w.getAttribute('data-abonnement'), fin: w && w.getAttribute('data-abonnement-etat'), jours: w && w.getAttribute('data-essai-jours'),
    texte: w ? w.innerText : '', boutons: w ? [...w.querySelectorAll('button')].map((x) => x.innerText.trim()) : [],
    bandeau: b ? { type: b.getAttribute('data-bandeau-abonnement'), seuil: b.getAttribute('data-seuil'), t: b.innerText, court: avant, haut: null } : null,
    porte: !!document.querySelector('[data-abonnement-requis]'), coque: !!document.querySelector('.vrm-app-shell'),
    deborde: document.documentElement.scrollWidth - window.innerWidth,
  };
  if (court) { court.click(); await new Promise((r) => setTimeout(r, 120)); if (lu.bandeau) lu.bandeau.haut = Math.round(b.getBoundingClientRect().height); }
  return lu;
});
const capture = (pg, nom) => pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: false }).catch(() => {});

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const SEUL = (process.env.BANC_SEUL || '').split(',').map((x) => x.trim()).filter(Boolean);
    const MORCEAUX = ['forfait', 'proposer', 'essai', 'ventes', 'achats', 'annonces', 'dashboard', 'journee', 'parametres', 'couches', 'nettes', 'etats', 'neuf', 'parrainage'];
    const inconnus = SEUL.filter((x) => !MORCEAUX.includes(x)); if (inconnus.length) dit(false, 'BANC_SEUL : morceau inconnu', inconnus.join(', '));
    const veut = (m) => !SEUL.length || SEUL.includes(m);
    // (21 déc. soir, Julien) « CHOISIS TON OFFRE » : trois tuiles, une carte par offre (glissées au téléphone, côte à côte à
    // l'ordinateur), UN bouton plein (celui de l'offre choisie), l'essai de la durée de la SOURCE, le paiement pas ouvert dit
    // une fois, la zone sombre aux couleurs de l'écran des offres. Serveur : les deux offres ouvertes, l'annuel ouvert.
    if (veut('forfait') || veut('proposer')) {
      console.log('\n── Choisis ton offre');
      const an = (px) => ({ ouvert: true, texte: px.texte, moisOfferts: PX.MOIS_OFFERTS });
      const ouvertes = { ...base, essaiDispo: true, lancement: null, offres: { extension: { ouvert: true, annuel: an(PX.EXTENSION_AN) }, pro: { ouvert: true, annuel: an(PX.PRO_AN) }, illimite: { ouvert: true, annuel: an(PX.ILLIMITE_AN) } } };
      const fermees = { ...base, essaiDispo: true, offres: { extension: { ouvert: false }, pro: { ouvert: false }, illimite: { ouvert: false } } };
      // ⚠️ (2 janv. 2027, banc remis à l'heure) L'écran jugé ici a été REMPLACÉ le 26 déc. (Julien : « c'est ça que je veux, un truc comme ça, en
      // noir avec le bleu » — src/abonnement/CartesOffres.jsx) : trois cartes (Starter, Pro, Elite) et Gratuit en rangée dessous, plus de tuiles ni
      // de piste à glisser ; au départ AUCUNE carte allumée, Pro mentionnée, le paiement prêt sous Pro. Mêmes règles qu'avant, sur ce dessin :
      // un seul bouton plein, celui de l'offre à payer ; prix entiers ; même hauteur, boutons alignés ; rien ne déborde.
      const GRANDES = ['extension', 'pro', 'illimite'];
      const lire = (pg) => pg.evaluate(() => {
        const z = document.querySelector('[data-offres-vitrine]'); if (!z) return null;
        const r = (e) => e.getBoundingClientRect(), vu = (e) => e.getClientRects().length > 0;
        const cartes = [...z.querySelectorAll('.co-carte[data-offre]')].map((c) => { const bt = [...c.querySelectorAll('.co-pied :is(a, button)')].filter(vu).pop(); return { k: c.getAttribute('data-offre'), allumee: c.hasAttribute('data-allumee'), choisie: c.hasAttribute('data-offre-choisie'),
          x: Math.round(r(c).left), w: Math.round(r(c).width), h: Math.round(r(c).height), top: Math.round(r(c).top), bas: bt ? Math.round(r(bt).bottom) : null, prix: (c.querySelector('[data-montant]') || {}).innerText || '', prixH: Math.round(r(c.querySelector('.co-prix')).height), suite: (c.querySelector('.co-suite') || {}).innerText || '', lignes: [...c.querySelectorAll('.co-lignes li')].filter(vu).length, paiement: !!c.querySelector('.co-payer') }; });
        const pleins = [...document.querySelectorAll('[data-vf-plein]')].filter(vu), g = z.querySelector('[data-offre="gratuit"]');
        const coupe = (e) => e.scrollWidth > e.clientWidth + 1;
        return { cartes, gratuit: g ? { top: Math.round(r(g).top), texte: g.innerText } : null, pleins: pleins.length, plein: pleins[0] ? (pleins[0].closest('[data-offre]') || z.querySelector('[data-offre-choisie]') || document.body).getAttribute('data-offre') : null,
          essai: (z.querySelector('[data-essai-sans-carte]') || {}).innerText || '', ferme: [...z.querySelectorAll('[data-forfait-ferme]')].filter(vu).length, mention: (z.querySelector('[data-mention-pro]') || { closest: () => null }).closest('[data-offre]')?.getAttribute('data-offre') || null,
          prixCoupe: [...z.querySelectorAll('.co-prix, .co-site button, .co-site label, .vs-t')].filter((t) => vu(t) && coupe(t)).map((t) => t.textContent.trim()),
          rassure: [...z.querySelectorAll('[data-rassure-ligne]')].filter(vu).length, texte: z.innerText, deborde: document.documentElement.scrollWidth - window.innerWidth };
      });
      if (veut('forfait')) {
      for (const sombre of [false, true]) {
        await essaie('forfait 1512 ' + sombre, async () => {
          const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ouvertes, largeur: 1512, sombre });
          await pg.waitForSelector('.co-carte', { timeout: 10000 }).catch(() => {});
          await pg.waitForTimeout(500);
          const o = await lire(pg), nom = `1512${sombre ? ' sombre' : ' clair'}`;
          dit(o && o.cartes.map((c) => c.k).join() === GRANDES.join() && o.gratuit && erreurs.length === 0, `${nom} : trois cartes (Starter, Pro, Elite), et Gratuit`, JSON.stringify(o && { c: o.cartes.map((c) => c.k), g: !!o.gratuit, e: erreurs.join('|') }));
          dit(o && new Set(o.cartes.map((c) => c.top)).size === 1 && o.cartes.every((c) => c.w >= 240) && o.cartes[0].x < o.cartes[1].x && o.cartes[1].x < o.cartes[2].x && o.gratuit.top > o.cartes[0].top + o.cartes[0].h, `${nom} : les trois cartes côte à côte, Gratuit dessous`, JSON.stringify(o && o.cartes.map((c) => [c.k, c.x, c.w, c.top])));
          dit(o && [PX.EXTENSION, PX.PRO, PX.ILLIMITE].every((p, i) => o.cartes[i].prix.includes(p.virgule)) && o.cartes.every((c) => c.prixH < 70) && o.prixCoupe.length === 0, `${nom} : le prix de chaque offre (la source), entier, sur une ligne`, JSON.stringify(o && { p: o.cartes.map((c) => c.prix), coupe: o.prixCoupe }));
          dit(o && o.pleins === 1 && o.plein === 'pro' && o.mention === 'pro' && !o.cartes.some((c) => c.allumee) && o.cartes.filter((c) => c.paiement).map((c) => c.k).join() === 'pro', `${nom} : UN bouton plein, celui de Pro (mentionné) ; aucune carte allumée avant son choix`, JSON.stringify(o && { p: o.pleins, pl: o.plein, m: o.mention, a: o.cartes.filter((c) => c.allumee).map((c) => c.k) }));
          dit(o && new RegExp(`${PX.ESSAI_JOURS} jours`).test(o.essai) && !/7 jours/.test(o.texte), `${nom} : l’essai de ${PX.ESSAI_JOURS} jours (la source), jamais 7`, o && o.essai);
          dit(o && o.deborde <= 0, `${nom} : rien ne déborde`, String(o && o.deborde));
          await pg.locator('[data-offres-vitrine]').scrollIntoViewIfNeeded().catch(() => {});
          await capture(pg, `forfait-1512-${sombre ? 'sombre' : 'clair'}`);
          await ctx.close();
        });
      }
      for (const sombre of [false, true]) await essaie(`forfait 390 ${sombre}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ouvertes, largeur: 390, sombre });
        await pg.waitForSelector('.co-carte', { timeout: 10000 }).catch(() => {});
        for (const cle of GRANDES) {   // (26 déc.) toucher une carte n'importe où la choisit ; plus de tuile ni de glissement
          const nom = `390 ${cle}${sombre ? ' sombre' : ''}`;
          await pg.locator(`.co-carte[data-offre="${cle}"] .co-pour`).tap({ timeout: 5000 });
          await pg.waitForTimeout(600);
          const o = await lire(pg), vue = o && o.cartes.find((c) => c.k === cle);
          dit(vue && vue.allumee && o.cartes.filter((c) => c.allumee).length === 1 && vue.x >= 0 && vue.x + vue.w <= 390 && o.deborde <= 0, `${nom} : toucher la carte l’allume, elle seule, entière à l’écran`, JSON.stringify(o && { a: o.cartes.filter((c) => c.allumee).map((c) => c.k), v: vue && [vue.x, vue.w], d: o.deborde }));
          dit(o && o.pleins === 1 && o.plein === cle && vue && vue.paiement, `${nom} : un seul bouton plein, sur la carte choisie`, JSON.stringify(o && { p: o.pleins, pl: o.plein }));
          // (24 déc., nouveau-client D5) le PRIX ENTIER de chaque version de site (« 9,… » au téléphone).
          dit(o && o.prixCoupe.length === 0, `${nom} : prix et sites entiers (pas « 9,… »)`, JSON.stringify(o && o.prixCoupe));
          await capture(pg, `forfait-390-${cle}-${sombre ? 'sombre' : 'clair'}`);
        }
        const g = await lire(pg);
        dit(g && g.gratuit && /0/.test(g.gratuit.texte) && g.gratuit.top > g.cartes[2].top, `390${sombre ? ' sombre' : ''} : Gratuit, une rangée sous les trois cartes, sans bouton plein`, JSON.stringify(g && g.gratuit));
        await ctx.close();
      });
      await essaie('forfait ferme', async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: fermees, largeur: 1512 });
        await pg.waitForSelector('[data-offres-vitrine]', { timeout: 10000 }).catch(() => {});
        const o = await lire(pg);
        dit(o && o.ferme === 1 && (o.texte.match(/Paiement pas encore ouvert/g) || []).length === 1 && o.pleins === 0, 'paiement pas ouvert : dit UNE fois, sur le bouton de l’offre choisie ; aucun bouton plein', JSON.stringify(o && { f: o.ferme, p: o.pleins }));
        await capture(pg, 'forfait-1512-ferme');
        await ctx.close();
      });
      // (26 déc., même dessin) Cartes de même hauteur, lignes et boutons alignés, ce qui rassure, « Comparer en détail », les trois questions, l'année.
      await essaie('forfait plus', async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ouvertes, largeur: 1512, sombre: true });
        await pg.waitForSelector('.co-carte', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(900);
        const o = await lire(pg);
        const faq = await pg.locator('[data-offres-vitrine] [data-faq]').count();
        dit(o && o.cartes.every((c) => c.lignes === 8) && erreurs.length === 0, 'plus : la même liste de huit lignes dans chaque carte (ce qui manque y est dit)', JSON.stringify(o && { l: o.cartes.map((c) => c.lignes), e: erreurs.join('|') }));
        // Le bouton de Pro est remplacé par son paiement (sous les cartes) : l'alignement se juge sur les boutons des cartes.
        const bas = o ? o.cartes.map((c) => c.bas).filter((b) => b != null) : [];
        dit(o && new Set(o.cartes.map((c) => c.h)).size === 1 && bas.length >= 2 && bas.every((b) => Math.abs(b - bas[0]) <= 1), 'plus : cartes de même hauteur, boutons alignés en bas', JSON.stringify(o && { h: o.cartes.map((c) => c.h), b: o.cartes.map((c) => c.bas) }));
        dit(o && o.rassure === 3 && faq === 3, 'plus : la ligne qui rassure (3) et trois questions', JSON.stringify({ r: o && o.rassure, faq }));
        await pg.locator('[data-formule="annuel"]').first().click({ timeout: 5000 }); await pg.waitForTimeout(600);
        const a = await lire(pg);
        // (26 déc.) Le montant PRÉLEVÉ (l'année) en grand, « soit … par mois » dessous : l'inverse du 21 déc., les deux toujours dits.
        dit(a && a.cartes[0].prix.includes(PX.EXTENSION_AN.virgule) && /8,33/.test(a.cartes[0].suite) && a.cartes[1].prix.includes(PX.PRO_AN.virgule) && /16,67/.test(a.cartes[1].suite), 'plus : à l’année, le montant prélevé (la source) et ce que ça fait par mois (8,33 / 16,67)', JSON.stringify(a && a.cartes.map((c) => [c.prix, c.suite])));
        const hautTable = () => pg.evaluate(() => { const t = document.querySelector('[data-forfait-table]'); return t ? Math.round((t.closest('.vf-depli') || t).getBoundingClientRect().height) : 0; });
        const avant = await hautTable();
        await pg.locator('[data-forfait-comparer]').click({ timeout: 5000 }); await pg.waitForTimeout(800);
        const apres = await hautTable();
        dit(avant <= 2 && apres > 200, '« Comparer en détail » : fermé d’abord, le tableau s’ouvre au toucher', JSON.stringify({ avant, apres }));
        await capture(pg, 'forfait-1512-sombre-comparer');
        await ctx.close();
      });
      }
      if (veut('proposer')) {
      // La proposition d'offre de l'app (`ProposerOffre`) : l'aperçu flouté sur Ventes — une carte, Pro et son prix, un seul bouton plein.
      // (2 janv. 2027) Jugée sur un abonnement FINI : Starter n'est plus en aperçu depuis le 22 déc. au soir (`apercuDeLEcran`).
      for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
        await essaie(`proposer ${largeur} ${sombre}`, async () => {
          const { ctx, pg } = await ouvrir(nav, { abo: { ...ouvertes, ...ETATS.expire }, tab: 'ventes', largeur, sombre });
          await pg.waitForSelector('[data-proposer-offre]', { timeout: 12000 }).catch(() => {});
          await pg.waitForTimeout(900);
          const q = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-proposer-offre]')]; const k = c[0]; if (!k) return { n: 0 };
            const r = k.getBoundingClientRect(); return { n: c.length, cible: k.getAttribute('data-proposer-cible'), fond: getComputedStyle(k).backgroundColor, boutons: k.querySelectorAll('[data-po-plein]').length, av: k.querySelectorAll('[data-proposer-avantages] li').length, dedans: r.left >= 0 && r.right <= innerWidth, texte: k.innerText }; });
          dit(q.n === 1 && q.cible === 'pro' && q.boutons === 1 && q.av >= 2 && q.dedans, `proposer ${largeur}${sombre ? ' sombre' : ''} : UNE carte, Tout VRM, un bouton plein, ses avantages, entière à l’écran`, JSON.stringify(q).slice(0, 300));
          await capture(pg, `proposer-${largeur}-${sombre ? 'sombre' : 'clair'}`);
          await ctx.close();
        });
      }
      // La même carte à deux autres endroits : la limite atteinte (Gratuit, 5/5 republications : vers Extension, bouton en
      // contour sur l'écran des offres) et le filigrane (scanner, offre Extension : vers Tout VRM).
      for (const sombre of [false, true]) await essaie(`proposer limite ${sombre}`, async () => {
        const abo = { ...ouvertes, plan: 'gratuit', quotas: { republication: { utilise: 5, plafond: 5, periode: 'mois' }, offre: { utilise: 1, plafond: 2, periode: 'jour' }, favori: { utilise: 3, plafond: 10, periode: 'mois' } } };
        const { ctx, pg } = await ouvrir(nav, { abo, largeur: 390, sombre });
        await pg.waitForSelector('[data-proposer-offre="quota"]', { timeout: 12000 }).catch(() => {});
        const q = await pg.evaluate(() => { const k = document.querySelector('[data-proposer-offre="quota"]'); return k ? { cible: k.getAttribute('data-proposer-cible'), plein: k.querySelectorAll('[data-po-plein]').length, pleinsEcran: [...document.querySelectorAll('[data-vf-plein], [data-po-plein]')].filter((b) => b.getClientRects().length).length } : null; });
        dit(q && q.cible === 'extension' && q.plein === 0 && q.pleinsEcran === 1, `limite atteinte${sombre ? ' sombre' : ''} : la carte vise Extension, bouton en contour (un seul plein à l’écran)`, JSON.stringify(q));
        await pg.locator('[data-proposer-offre="quota"]').scrollIntoViewIfNeeded().catch(() => {});
        await pg.waitForTimeout(500);
        await capture(pg, `proposer-limite-390-${sombre ? 'sombre' : 'clair'}`);
        await ctx.close();
      });
      for (const [largeur, sombre] of [[390, true], [1512, false]]) await essaie(`proposer filigrane ${largeur}`, async () => {
        // (2 janv. 2027) Jugé sur le Gratuit : à 9,99 € Vinted le scanner ne s'ouvre plus dans l'app (1er janv., FEUILLES_DE_DONNEES). Les DROITS sont
        // ceux de la règle du serveur, que la route rend toujours : sans eux l'app dit « pas su » et ne propose rien.
        const { droitsDuPlan } = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js')).href);
        const { ctx, pg } = await ouvrir(nav, { abo: { ...ouvertes, plan: 'gratuit', droits: droitsDuPlan('gratuit', null) }, largeur, sombre });
        await pg.waitForSelector('[data-offres-vitrine], [data-abonnement]', { timeout: 12000 }).catch(() => {});
        await pg.waitForTimeout(800);
        await pg.evaluate(() => { try { window.dispatchEvent(new Event('vrm:scanner-filigrane')); } catch (_) {} });
        await pg.waitForSelector('[data-proposer-offre="filigrane"]', { timeout: 12000 }).catch(() => {});
        await pg.waitForTimeout(700);
        const q = await pg.evaluate(() => { const k = document.querySelector('[data-proposer-offre="filigrane"]'); return k ? { cible: k.getAttribute('data-proposer-cible'), av: k.querySelectorAll('[data-proposer-avantages] li').length } : null; });
        dit(q && q.cible === 'pro' && q.av === 3, `filigrane ${largeur} : la carte « Ton filigrane sur chaque photo » vise Tout VRM`, JSON.stringify(q));
        await capture(pg, `proposer-filigrane-${largeur}-${sombre ? 'sombre' : 'clair'}`);
        await ctx.close();
      });
      // Ventes en aperçu : le geste du vide est une touche, la proposition porte le seul plein.
      await essaie('aperçu ventes, un seul plein', async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: { ...ouvertes, ...ETATS.expire }, tab: 'ventes', largeur: 390, sombre: true });
        await pg.waitForSelector('[data-proposer-offre]', { timeout: 12000 }).catch(() => {});
        await pg.waitForTimeout(800);
        const q = await pg.evaluate(() => ({ plein: document.querySelectorAll('.n-v4-plein').length, touche: !!document.querySelector('[data-vide-apercu] .sb-touche'), vide: !!document.querySelector('[data-ux-vide-ecran="ventes"]') }));
        dit(!q.vide || (q.plein === 0 && q.touche), 'Ventes en aperçu : « Relier un compte » en touche, aucun plein à côté de la proposition', JSON.stringify(q));
        await ctx.close();
      });
      if (process.env.BANC_VIDEO) await essaie('forfait vidéo', async () => {
        const dir = process.env.BANC_VIDEO;
        const { ctx: c2, pg } = await ouvrir(nav, { abo: ouvertes, largeur: 390, sombre: true, video: { dir, w: 430, h: 900 } });
        await pg.waitForSelector('[data-offres-vitrine]', { timeout: 10000 }).catch(() => {});
        await pg.locator('[data-offres-vitrine]').scrollIntoViewIfNeeded().catch(() => {});
        await pg.evaluate(() => { const z = document.querySelector('[data-offres-vitrine] .co-grille'); if (z) z.scrollIntoView({ block: 'start' }); window.scrollBy(0, -20); });
        await pg.waitForTimeout(900);
        for (const k of ['extension', 'illimite', 'pro']) { await pg.locator(`[data-co-choisir="${k}"]`).click(); await pg.waitForTimeout(900); }
        await pg.locator('[data-formule="annuel"]').first().click().catch(() => {}); await pg.waitForTimeout(1100);
        await pg.locator('[data-co-choisir="extension"]').click(); await pg.waitForTimeout(800);
        await pg.locator('[data-formule="mensuel"]').first().click().catch(() => {}); await pg.waitForTimeout(1000);
        const v = pg.video(); await c2.close();
        console.log('VIDEO ' + (v ? await v.path() : 'aucune'));
      });
    }
    }
    if (veut('essai')) {
    console.log('\n── L’essai');
    await essaie('J-5', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.essai5 });
      const p = await lirePage(pg);
      dit(p.fin === 'essai' && p.jours === '5' && /Encore 5 jours d'essai/.test(p.texte) && new RegExp(String.raw`${PX.PRO.virgule}\s€ \/ mois`).test(p.texte) && /sauf si tu résilies avant/.test(p.texte) && erreurs.length === 0, 'J-5 : la page dit les jours restants, le prix qui suivra et qu’on peut résilier avant', `${p.fin} · ${p.jours} · ${p.texte.replace(/\n/g, ' ').slice(0, 160)} ${erreurs.join('|')}`);
      dit(!p.bandeau, '  J-5 : la coque se tait', JSON.stringify(p.bandeau));
      dit(p.boutons.includes('Résilier') && p.boutons.some((x) => /Carte et factures/.test(x)), '  « Résilier » (2 clics : la rangée, puis la confirmation) et « Carte et factures » (la page de Stripe, une rangée)', p.boutons.join(' · '));
      await capture(pg, 'essai-j5-1512'); await ctx.close();
    });
    for (const [nom, j, seuil, re] of [['essai3', 3, 'j3', /dans 3\s*jours/], ['essai1', 1, 'j1', /demain/]]) {
      await essaie(nom, async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS[nom], tab: 'dashboard', vue: 'reglages', largeur: 390 });
        const p = await lirePage(pg);
        dit(p.bandeau && p.bandeau.type === 'essai' && p.bandeau.seuil === seuil && re.test(p.bandeau.t) && new RegExp(String.raw`${PX.PRO.virgule}`).test(p.bandeau.t), `J-${j} : une ligne discrète dans la coque (« ${re.source} »)`, JSON.stringify(p.bandeau));
        dit(p.bandeau && p.bandeau.court && p.bandeau.court.includes(String(j)) && /Gérer/.test(p.bandeau.court) && p.bandeau.haut <= 64, '  390 px : UNE ligne avant le toucher, les jours et « Gérer »', JSON.stringify(p.bandeau));
        dit(p.deborde <= 0, `  390 px : rien ne déborde`, String(p.deborde));
        await capture(pg, `essai-j${j}-390`);
        await pg.locator('[data-bandeau-abonnement] button', { hasText: 'Gérer' }).first().click(); await pg.waitForTimeout(1500);
        // (21 déc.) La page Abonnement peut encore dire « chargement » à 1,5 s : on attend qu'elle ait LU son état (10 s au plus).
        await pg.waitForFunction(() => { const w = document.querySelector('[data-abonnement]'); return w && w.getAttribute('data-abonnement') !== 'chargement'; }, null, { timeout: 10000 }).catch(() => {});
        const q = await lirePage(pg);
        dit(q.etat === 'actif' && q.fin === 'essai', '  « Gérer » ouvre la page Abonnement', `${q.etat} · ${q.fin}`);
        await pg.locator('[data-bandeau-abonnement] [aria-label^="Masquer"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        dit(!(await lirePage(pg)).bandeau, '  ×  la masque pour la journée');
        await ctx.close();
      });
    }
    // (4 déc., A4) Le bandeau parle la langue choisie (Paramètres → Langue, `vrm_langue`) : il était écrit en français seulement.
    await essaie('essai3 en', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.essai3, tab: 'dashboard', vue: 'reglages', largeur: 390 });
      await pg.evaluate(() => { try { localStorage.setItem('vrm_langue', 'en'); } catch (_) {} }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4500);
      const p = await lirePage(pg);
      const b = await pg.evaluate(() => { const x = document.querySelector('[data-bandeau-abonnement]'); return x ? { boutons: [...x.querySelectorAll('button')].map((y) => (y.innerText || '').trim() || y.getAttribute('aria-label')) } : null; });
      dit(p.bandeau && /free trial/i.test(p.bandeau.t) && /in 3 days/.test(p.bandeau.t) && !/essai|Gérer/.test(p.bandeau.t) && b && b.boutons.includes('Manage') && b.boutons.includes('Hide for today'), '  en anglais : le bandeau, « Manage » et « Hide for today » traduits', JSON.stringify({ t: p.bandeau && p.bandeau.t, b }));
      // (7 déc., revue n° 48) la date et le prix aussi : jamais « 10 décembre » ni « 16,99 € / mois » dans la phrase anglaise.
      dit(p.bandeau && new RegExp(PX.PRO.anglais.replace(".", "\\.") + " per month").test(p.bandeau.t) && /(January|February|March|April|May|June|July|August|September|October|November|December)/.test(p.bandeau.t) && !new RegExp(String.raw`[àéû]|mois|janv|févr|avr|juil|déc|${PX.PRO.virgule}`).test(p.bandeau.t), `  en anglais : la date et le prix en anglais (« ${PX.PRO.anglais} per month »)`, p.bandeau && p.bandeau.t);
      await capture(pg, 'essai-j3-390-en');
      await ctx.close();
    });
    await essaie('essai3 en sombre', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.essai3, tab: 'dashboard', vue: 'reglages', largeur: 390, sombre: true });
      await pg.evaluate(() => { try { localStorage.setItem('vrm_langue', 'en'); } catch (_) {} }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4500);
      const p = await lirePage(pg);
      dit(p.bandeau && new RegExp(PX.PRO.anglais.replace(".", "\\.") + " per month").test(p.bandeau.t) && p.deborde <= 0, '  en anglais, sombre : la même phrase, rien ne déborde', p.bandeau && p.bandeau.t);
      await capture(pg, 'essai-j3-390-en-sombre');
      await ctx.close();
    });
    await essaie('essai résilié', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.essai1Resilie });
      const p = await lirePage(pg);
      dit(p.fin === 'essai-resilie' && /rien ne sera prélevé/i.test(p.texte) && p.boutons.some((x) => /Reprendre/.test(x)) && !p.boutons.includes('Résilier'), 'essai résilié : « rien ne sera prélevé », et « Reprendre »', p.texte.replace(/\n/g, ' ').slice(0, 160));
      dit(p.bandeau && /Rien ne sera prélevé/.test(p.bandeau.t), '  la coque le redit à J-1', JSON.stringify(p.bandeau));
      await ctx.close();
    });

    }
    console.log('\n── L’expiration : un aperçu où rien de réel ne se lit (21 déc.), aucune action');
    const lireApercu = (pg, tab, secrets) => pg.evaluate(({ tab, secrets }) => {
      const r = document.querySelector('[data-attente-ecran="' + tab + '"]');
      if (!r) return null;
      const fl = [...r.querySelectorAll('[data-apercu-floute]')];
      // ⚠️ (21 déc., Julien : « tout sera flouté, quoi. Ça montrera pas les vraies informations ») Plus d'extrait : AUCUNE
      // ligne nette, les 3 premières non plus. Les lignes sont celles que la règle a RANGÉES (`data-apercu-liste` +
      // `data-apercu-rang`, src/abonnement/apercu.js) — une liste par groupes, un tableau compris.
      const net = (e) => !e.closest('[data-apercu-floute]');
      const rangees = [...r.querySelectorAll('[data-apercu-liste][data-apercu-rang]')];
      const lignesNettes = rangees.filter(net).map((e) => e.getAttribute('data-apercu-rang') + ':' + (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40));
      // Tout texte LISIBLE de l'écran (ni flouté, ni gardé, ni style/script) : aucun chiffre (montant, nombre, code de
      // retrait, date), aucune donnée inventée de l'exemple (titre d'article, pseudo, point relais, code).
      const lisibles = [];
      const marche = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
      for (let n = marche.nextNode(); n; n = marche.nextNode()) {
        const t = (n.nodeValue || '').trim(); const el = n.parentElement;
        if (!t || !el || el.closest('[data-apercu-floute], [data-apercu-garde], style, script, template, noscript')) continue;
        lisibles.push(t);
      }
      const texteLisible = lisibles.join(' | ');
      const chiffres = lisibles.filter((t) => /\d/.test(t));
      const donnees = secrets.filter((x) => texteLisible.includes(x));
      // Les nombres seuls de TOUTE la page, hors de l'écran compris (barres de navigation « Ventes 3 », pastille « 2 » des messages dans l'en-tête) : des
      // données, cachés en aperçu. Un nombre seul, visible, hors de la carte. Seule exception : le voyant de l'extension
      // (`data-ie-etat`, « 0 » navigateur allumé, src/extension/IndicateurExtension.jsx) dit l'état de l'OUTIL, aucune donnée de vente.
      const vu = (e) => { if (!e.getClientRects().length) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || Number(c.opacity) < 0.05) return false; } return true; };
      const pastilles = [...document.body.querySelectorAll('*')]
        .filter((e) => e.children.length === 0 && /^\d+\+?$/.test((e.textContent || '').trim()) && !e.closest('[data-carte-apercu], [data-apercu-floute], [data-ie-etat], style, script') && vu(e))
        .map((e) => (e.className && typeof e.className === 'string' ? e.className.split(/\s+/)[0] : e.tagName) + ':' + (e.textContent || '').trim());
      const echantillon = fl.map((e) => (e.innerText || '').trim()).find((t) => t.length > 6) || '';
      const s = fl[0] ? getComputedStyle(fl[0]) : null;
      document.getSelection().removeAllRanges();
      const plage = document.createRange(); plage.selectNodeContents(r); document.getSelection().addRange(plage);
      const choisi = document.getSelection().toString(); document.getSelection().removeAllRanges();
      // (21 déc.) CHAQUE partie floutée l'est vraiment à l'écran (pas seulement la première) : une règle qui passe devant le flou
      // (le pont des contrôles natifs) laissait lisibles des onglets marqués floutés.
      const pasFlous = fl.filter((e) => !/blur/.test(getComputedStyle(e).filter)).map((e) => (e.className && typeof e.className === 'string' ? e.className.split(/\s+/)[0] : e.tagName) + ':' + (e.innerText || '').trim().slice(0, 16));
      return {
        pasFlous: pasFlous.slice(0, 6), nPasFlous: pasFlous.length,
        apercu: r.hasAttribute('data-apercu'), floutes: fl.length, rangees: rangees.length, lignesNettes, pastilles, chiffres: chiffres.slice(0, 8), nChiffres: chiffres.length, donnees, lisibles: lisibles.slice(0, 12),
        inertes: fl.every((e) => e.hasAttribute('inert') && e.getAttribute('aria-hidden') === 'true'),
        flou: s ? s.filter : '', selection: s ? (s.userSelect || s.webkitUserSelect) : '',
        echantillon: echantillon.slice(0, 30), copiable: !!echantillon && choisi.includes(echantillon.slice(0, 12)),
        carte: (document.querySelector('[data-carte-apercu]') || {}).innerText || '', carteBouton: !!document.querySelector('[data-carte-apercu] [data-apercu-reprendre]'),
        porte: !!document.querySelector('[data-abonnement-requis]'), coque: !!document.querySelector('.vrm-app-shell'),
        deborde: document.documentElement.scrollWidth - window.innerWidth,
      };
    }, { tab, secrets });
    for (const [tab, largeur, sombre, plan = 'expire'] of [['ventes', 1512, false], ['achats', 1512, false], ['annonces', 390, true], ['ventes', 390, false], ['dashboard', 1512, true], ['dashboard', 390, false, 'impayeFini'], ['journee', 390, false], ['journee', 1512, true], ['journee', 390, false, 'impayeFini']]) {
      // (2 janv. 2027) Le Gratuit jamais abonné et Starter ne sont plus en aperçu (23 et 24 déc., Julien) : jugés au morceau « nettes ».
      // Aujourd'hui, lui, est jugé sur un abonnement fini et un impayé : il ne l'était que sur le Gratuit.
      if (!veut(tab)) continue;
      await essaie(`aperçu ${tab} ${largeur} ${plan}`, async () => {
        const { ctx, pg, rest, erreurs } = await ouvrir(nav, { abo: ETATS[plan], tab, vue: 'reglages', largeur, sombre, donnees: tab === 'ventes' && largeur > 600 ? 'plus' : true });
        await pg.waitForTimeout(1500);
        // (21 déc.) Machine lente : à 1512 px, Ventes peut encore montrer son squelette (`aria-busy`) à 5 s — on attend que
        // l'écran ait FINI de lire (15 s au plus), jamais un délai de plus à l'aveugle ; un squelette jugé n'a aucun texte.
        await pg.waitForFunction((tab) => { const r = document.querySelector('[data-attente-ecran="' + tab + '"]'); return !!r && r.getAttribute('data-attente') === 'pret' && !r.querySelector('[aria-busy="true"]'); }, tab, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(300);
        const a = await lireApercu(pg, tab, secretsDe(await exemple(tab === 'ventes' && largeur > 600)));
        const nom = `${tab} ${largeur}${sombre ? ' sombre' : ''}${plan !== 'expire' ? ' · ' + plan : ''}`;
        dit(a && !a.porte && a.coque && a.apercu && erreurs.length === 0, `${nom} : l’app s’ouvre en APERÇU (pas la porte), sur des données lues`, JSON.stringify(a && { porte: a.porte, coque: a.coque, apercu: a.apercu, lectures: rest.lectures }) + ' ' + erreurs.join('|'));
        // Une liste de 4 lignes ou plus (Ventes, Annonces, Ma journée dans l'exemple) : l'extrait.
        // (21 déc., Julien : « tout sera flouté ») : des lignes rangées, et AUCUNE nette (les 3 premières non plus).
        // Argent et Aujourd'hui sont faits de cartes, pas de listes : aucune ligne rangée n'y est exigée (leurs textes sont jugés juste après).
        dit(a && (a.rangees >= 1 || ['dashboard', 'journee'].includes(tab)) && a.lignesNettes.length === 0, '  AUCUNE ligne nette : chaque ligne de chaque liste floutée, les 3 premières aussi', JSON.stringify(a && { rangees: a.rangees, nettes: a.lignesNettes.slice(0, 4) }));
        dit(a && a.nChiffres === 0, '  aucun chiffre lisible (montant, nombre d’un onglet, code de retrait, date)', JSON.stringify(a && a.chiffres));
        dit(a && a.pastilles.length === 0, '  aucun nombre seul lisible dans toute la page (barres de navigation, pastille de l’en-tête, écran)', JSON.stringify(a && a.pastilles));
        dit(a && a.donnees.length === 0, '  aucune donnée lisible (titre d’article, pseudo, point relais, code)', JSON.stringify(a && { donnees: a.donnees.slice(0, 6), lisibles: a.lisibles }));
        dit(a && a.floutes > 0 && a.inertes && /blur/.test(a.flou) && a.nPasFlous === 0 && a.selection === 'none', '  le reste flouté fort (chaque partie), `inert` + `aria-hidden`, non sélectionnable', JSON.stringify(a && { n: a.floutes, inertes: a.inertes, flou: a.flou, pasFlous: a.nPasFlous, ex: a.pasFlous, sel: a.selection }));
        const copie = await pg.evaluate((tab) => { const f = document.querySelector('[data-attente-ecran="' + tab + '"] [data-apercu-floute]'); if (!f) return null; const ev = new Event('copy', { bubbles: true, cancelable: true }); f.dispatchEvent(ev); return ev.defaultPrevented; }, tab);
        dit(copie === true, '  copier dans l’écran est refusé', String(copie));
        if (plan === 'impayeFini') dit(a && /pas passé|paiement/i.test(a.carte) && a.carteBouton, '  la carte nette d’un impayé : le paiement, et son bouton', a && a.carte.replace(/\n/g, ' · '));
        else if (plan === 'expire') dit(a && /Ton abonnement a pris fin/.test(a.carte) && /rien n'est supprimé/.test(a.carte) && /Reprendre l'abonnement/.test(a.carte), '  la carte nette : « a pris fin · rien n’est supprimé · Reprendre l’abonnement »', a && a.carte.replace(/\n/g, ' · '));
        else dit(a && a.carte.length > 0 && a.carteBouton, `  la carte nette de l’offre (${plan}) et son bouton`, a && a.carte.replace(/\n/g, ' · '));
        dit(a && a.deborde <= 0, '  rien ne déborde', String(a && a.deborde));
        await capture(pg, `apercu-${tab}-${largeur}${sombre ? '-sombre' : ''}${plan !== 'expire' ? '-' + plan : ''}`);
        // Aucune action : un clic sur un bouton NET de l'écran est arrêté.
        // (2 janv. 2027) Les onglets de vue de Ventes restent touchables pour un ancien abonné (20 déc. : relire ses ventes d'AVANT la fin). Ici tout est
        // d'APRÈS la fin : chaque onglet touché doit rester flouté.
        const vues = await pg.locator(`[data-attente-ecran="${tab}"] [data-apercu-garde="nav"]:visible`).count(), fuites = [];
        for (let i = 0; i < vues; i++) { await pg.locator(`[data-attente-ecran="${tab}"] [data-apercu-garde="nav"]:visible`).nth(i).click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(900); const v = await lireApercu(pg, tab, secretsDe(await exemple(tab === 'ventes' && largeur > 600))); if (!v || v.nChiffres || v.donnees.length || v.lignesNettes.length) fuites.push([i, v && v.chiffres, v && v.donnees.slice(0, 3), v && v.lignesNettes]); }
        if (tab === 'ventes') dit(vues > 1 && fuites.length === 0, `  chaque onglet de vue touché (${vues}) : toujours rien de lisible`, JSON.stringify(fuites));
        const avant = { ecr: rest.ecritures, url: pg.url() };
        // Un bouton NET (ni flouté ni dans un bloc flouté) ; s'il n'y en a aucun (tout bouton flouté, 20 déc.), un élément net
        // de l'écran (titre, ligne de l'extrait) : le geste doit être arrêté pareil, et faire signe à la carte.
        const PAS_FLOU = ':not([data-apercu-garde]):not([data-apercu-floute]):not([data-apercu-floute] *):not([inert] *)';
        let b = pg.locator(`[data-attente-ecran="${tab}"] button${PAS_FLOU}:visible`).first();
        if (!(await b.count())) b = pg.locator(`[data-attente-ecran="${tab}"] :is(h1, h2, h3, tr, li, [role="row"])${PAS_FLOU}:visible`).first();
        const nb = await b.count();
        // (21 déc.) Tout flouté : un écran peut n'avoir AUCUN bouton net. On touche alors, au doigt, la première ligne
        // rangée (floutée, `inert`) : le geste tombe sur l'écran, qui doit l'arrêter et montrer la carte.
        let cible = '';
        if (nb) { await b.click({ timeout: 3000 }).catch(() => {}); cible = 'bouton net'; }
        else {
          const pt = await pg.evaluate((tab) => { const e = [...document.querySelectorAll('[data-attente-ecran="' + tab + '"] [data-apercu-rang]')].find((x) => { const q = x.getBoundingClientRect(); return q.width > 20 && q.height > 10 && q.top > 0 && q.bottom < innerHeight - 200; }); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, tab);
          if (pt) { await pg.mouse.click(pt.x, pt.y); cible = 'ligne floutée'; }
          else {   // (2 janv.) un écran de cartes (Argent) : sa première partie floutée, dégagée de la carte
            const pf = await pg.evaluate((tab) => { const r = document.querySelector('[data-attente-ecran="' + tab + '"]'); for (const e of r.querySelectorAll('[data-apercu-floute]')) { const q = e.getBoundingClientRect(), x = q.left + Math.min(20, q.width / 2), y = q.top + q.height / 2; if (q.width > 20 && q.height > 8 && y > 0 && y < innerHeight && r.contains(document.elementFromPoint(x, y))) return { x, y }; } return null; }, tab);
            if (pf) { await pg.mouse.click(pf.x, pf.y); cible = 'partie floutée'; }
          }
        }
        await pg.waitForTimeout(700);
        const apres = await pg.evaluate(() => ({ signe: (document.querySelector('[data-carte-apercu]') || {}).getAttribute ? document.querySelector('[data-carte-apercu]').getAttribute('data-signe') : null, feuille: !!document.querySelector('[role="dialog"]:not([data-carte-apercu])') }));
        dit(!!cible && apres.signe && !apres.feuille && pg.url() === avant.url, '  aucune action : un toucher dans l’écran (bouton net, sinon une ligne floutée) ne fait rien d’autre que montrer la carte', JSON.stringify({ boutons: nb, cible, ...apres }));
        // Les actions de la ligne de titre (« Tout imprimer », « Publier »…), où qu'elles soient rendues.
        const actions = pg.locator('.vrm-main button:visible', { hasText: /imprimer|publier|répondre|exporter|scanner|générer/i });
        const na = await actions.count();
        let fuite = '';
        for (let i = 0; i < Math.min(na, 4); i++) {
          const t = (await actions.nth(i).innerText().catch(() => '')).trim();
          await actions.nth(i).click({ timeout: 2000 }).catch(() => {}); await pg.waitForTimeout(400);
          if (await pg.evaluate(() => !!document.querySelector('[role="dialog"]:not([data-carte-apercu]), .vrm-sheet, [data-feuille]'))) { fuite = t; break; }
        }
        dit(!fuite, `  aucune action de la ligne de titre ne s’ouvre (${na} essayée(s))`, fuite);
        // Aucune écriture : celles que l'app tente sont refusées AVANT le réseau.
        const r = await pg.evaluate(async (o) => { const x = await fetch(o + '/rest/v1/app_data?on_conflict=owner,id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]' }); return { s: x.status, j: await x.json().catch(() => null) }; }, rest.origine || 'https://lgonxzrzjcqthjtbdpzo.supabase.co');
        dit(r.s === 403 && r.j && r.j.code === 'vrm-lecture-seule' && rest.ecritures === 0, '  AUCUNE écriture n’atteint la base (garde : refus sur place)', JSON.stringify(r) + ` · parties=${rest.ecritures}`);
        await ctx.close();
      });
    }
    // (2 janv. 2027) CE QUI S'OUVRE PAR-DESSUS L'ÉCRAN. La fuite trouvée ce jour-là : la recherche (Ctrl+K), posée hors de l'écran, listait titres,
    // N°, prix de vente et d'achat en clair à un abonnement fini, et la feuille d'outils de Ventes laissait toucher « Exporter les ventes ».
    // Jugé : toute la page (pas l'écran seul), texte, infobulles et noms lus à voix haute ; la carte devant ; fermer et « Reprendre » marchent.
    if (veut('couches')) {
      console.log('\n── Par-dessus l’écran');
      const lirePageEntiere = (pg, secrets, tab) => pg.evaluate(({ secrets, tab }) => {
        const vu = (e) => { if (!e.getClientRects().length) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || Number(c.opacity) < 0.05) return false; } return true; };
        const LIBRE = '[data-apercu-floute], [data-carte-apercu], [data-ie-etat], [data-ie-feuille], .n-laterale-carte, style, script, template, noscript';
        const noms = [...new Set([...document.querySelectorAll('.n-laterale-carte, [data-ie-feuille]')].map((e) => e.textContent).join(' ').split(/\s+/))];
        const s = secrets.filter((x) => !noms.includes(x)), donnees = [], chiffres = [], dits = [];
        const ecran = document.querySelector('[data-attente-ecran]'), horsReglages = tab !== 'settings';
        const m = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = m.nextNode(); n; n = m.nextNode()) { const t = (n.nodeValue || '').trim(), e = n.parentElement; if (!t || !e || e.closest(LIBRE) || !vu(e)) continue;
          if (!horsReglages && ecran && ecran.contains(e)) continue;
          if (s.some((x) => t.includes(x)) && !/^vendeuse_[ab]$/.test(t)) donnees.push(t.slice(0, 50)); if (/\d/.test(t)) chiffres.push(t.slice(0, 40)); }
        for (const e of document.querySelectorAll('[title], [aria-label], [alt]')) { if (e.closest(LIBRE) || !vu(e) || (!horsReglages && ecran && ecran.contains(e))) continue; for (const k of ['title', 'aria-label', 'alt']) { const v = e.getAttribute(k) || ''; if (s.some((x) => v.includes(x)) && !/vendeuse_[ab]/.test(v)) dits.push(k + ' : ' + v.slice(0, 50)); } }
        const carte = document.querySelector('[data-carte-apercu]'), b = carte && carte.querySelector('[data-apercu-reprendre]'), q = b && b.getBoundingClientRect();
        const dessus = q && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return { donnees: donnees.slice(0, 6), chiffres: chiffres.slice(0, 6), dits: dits.slice(0, 4), couche: !!document.querySelector('[role="dialog"][data-apercu], .vrm-global-search[data-apercu]'), carteDevant: !!b && !!dessus && b.contains(dessus) };
      }, { secrets, tab });
      const lateral = (t) => async (pg) => { await pg.locator('.n-laterale').getByText(t, { exact: true }).first().click({ timeout: 5000 }); };
      const chercher = (q) => async (pg) => { await pg.locator('.n-laterale').getByText('Chercher', { exact: true }).first().click({ timeout: 5000 }); await pg.waitForTimeout(900); const i = pg.locator('input:focus'); if (q) await i.fill(q, { timeout: 5000 }); };
      const telephoneMenu = async (pg) => { await pg.locator('[data-v4-rond="menu"]:visible').first().tap({ timeout: 5000 }); };
      for (const [nom, tab, largeur, plan, geste] of [
        ['la recherche, une lettre', 'journee', 1512, 'expire', chercher('a')], ['la recherche, une marque', 'ventes', 1512, 'impayeFini', chercher('asics')],
        ['la recherche vide (dernières ventes, exports)', 'ventes', 1512, 'expire', chercher('')], ['la recherche depuis Paramètres', 'settings', 1512, 'expire', chercher('a')],
        ['les notifications', 'ventes', 1512, 'expire', async (pg) => { await pg.locator('button[aria-label*="otif"]:visible').first().click({ timeout: 5000 }); }],
        ['« Créer une nouvelle annonce »', 'ventes', 1512, 'expire', lateral('Créer une nouvelle annonce')], ['« Publications »', 'ventes', 1512, 'expire', lateral('Publications')],
        ['l’extension', 'ventes', 1512, 'expire', async (pg) => { await pg.getByText('Extension en ligne').first().click({ timeout: 5000 }); }], ['le Cloud, par son lien', 'cloud', 1512, 'expire', async () => {}],
        ['les outils de Ventes (« Exporter les ventes »)', 'ventes', 390, 'expire', telephoneMenu], ['les outils d’Annonces', 'annonces', 390, 'expire', telephoneMenu], ['la recherche au téléphone (Menu)', 'menu', 390, 'expire', async (pg) => { await pg.getByText('Chercher dans VRM').first().tap({ timeout: 5000 }); await pg.waitForTimeout(900); await pg.locator('[data-recherche-champ]').first().fill('a', { timeout: 5000 }); }],
      ]) await essaie('couche ' + nom, async () => {
        const { ctx, pg, rest, erreurs } = await ouvrir(nav, { abo: ETATS[plan], tab, vue: 'reglages', largeur, donnees: true });
        await pg.waitForTimeout(600); await geste(pg); await pg.waitForTimeout(1500);
        const r = await lirePageEntiere(pg, secretsDe(await exemple(false)), tab);
        dit(r.couche && !r.donnees.length && !r.chiffres.length && !r.dits.length && !erreurs.length, `${nom} (${largeur}, ${plan}) : ouverte, et rien de réel lisible dans toute la page`, JSON.stringify({ ...r, e: erreurs.join('|') }));
        // Un geste dans la couche, à un endroit dégagé de la carte : rien ne s'ouvre, rien n'est téléchargé ni écrit ; la carte fait signe.
        let fichier = false; pg.on('download', () => { fichier = true; });
        const pt = await pg.evaluate(() => { const c = document.querySelector('[role="dialog"][data-apercu], .vrm-global-search[data-apercu]'); if (!c) return null; for (const e of [...c.querySelectorAll('[data-apercu-floute]')]) { const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; if (q.width > 10 && y > 0 && y < innerHeight && c.contains(document.elementFromPoint(x, y))) return { x, y }; } return null; });
        if (pt) { await pg.mouse.click(pt.x, pt.y); await pg.waitForTimeout(700); }
        const signe = await pg.evaluate(() => (document.querySelector('[data-carte-apercu]') || { getAttribute: () => null }).getAttribute('data-signe'));
        dit(r.carteDevant && (!pt || !!signe) && !fichier && rest.ecritures === 0, '  la carte est devant ; toucher la couche ne fait que la montrer (ni export, ni écriture)', JSON.stringify({ devant: r.carteDevant, touche: !!pt, signe, fichier, ecritures: rest.ecritures }));
        await capture(pg, `couche-${nom.replace(/[^a-zà-ÿ]+/gi, '-').slice(0, 30)}-${largeur}`);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(900);
        const ferme = await pg.evaluate(() => !document.querySelector('[role="dialog"][data-apercu], .vrm-global-search[data-apercu]'));
        dit(ferme, '  elle se ferme (Échap) : jamais un cul-de-sac');
        await ctx.close();
      });
      await essaie('couche, la croix et Reprendre', async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS.expire, tab: 'ventes', vue: 'reglages', largeur: 1512, donnees: true });
        await lateral('Publications')(pg); await pg.waitForTimeout(1200);
        await pg.locator('.n-feuille-croix').click({ timeout: 5000 }); await pg.waitForTimeout(900);
        dit((await pg.locator('.n-feuille').count()) === 0, 'la croix ferme la feuille floutée');
        await lateral('Publications')(pg); await pg.waitForTimeout(1200);
        await pg.locator('[data-apercu-reprendre]').click({ timeout: 5000 }); await pg.waitForTimeout(2500);
        const o = await pg.evaluate(() => ({ abo: !!document.querySelector('[data-abonnement]'), couche: !!document.querySelector('.n-feuille[data-apercu]') }));
        dit(o.abo && !o.couche, '« Reprendre l’abonnement », une feuille ouverte derrière : l’écran Abonnement, rien devant', JSON.stringify(o));
        await ctx.close();
      });
      await essaie('pastilles', async () => {
        for (const [plan, attendu] of [['expire', 0], ['actif', 1]]) {
          const { ctx, pg } = await ouvrir(nav, { abo: ETATS[plan], tab: 'settings', vue: 'reglages', largeur: 1512, donnees: true });
          const n = await pg.evaluate(() => [...document.querySelectorAll('.vrm-nav-nouveaux, .vrm-nav-nouveaux + .vrm-sr-seul')].filter((e) => getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length).length);
          dit(attendu ? n > 0 : n === 0, attendu ? 'abonné : la pastille rouge des onglets est bien là (le contrôle sait la voir)' : 'abonnement fini : aucune pastille d’onglet, Paramètres compris', String(n));
          await ctx.close();
        }
      });
    }
    // (23 et 24 déc., Julien) LES DEUX OFFRES QUI NE SONT PLUS EN APERÇU. Gratuit jamais abonné : « tu peux voir tes achats et tes ventes, mais pas la
    // somme de tout ça » ⇒ le détail net et utilisable, chaque somme fermée, recherche comprise. Starter Vinted : Ventes n'est pas monté.
    if (veut('nettes')) {
      console.log('\n── Gratuit et Starter');
      await essaie('gratuit, Aujourd’hui', async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.gratuit, tab: 'journee', vue: 'reglages', largeur: 390, donnees: true });
        await pg.waitForTimeout(1500);
        const r = await pg.evaluate(() => { const e = document.querySelector('[data-attente-ecran="journee"]'); return e ? { apercu: e.hasAttribute('data-apercu'), carte: !!document.querySelector('[data-carte-apercu]'), texte: e.innerText, montants: (e.innerText.match(/\d[\d\s.,]*€/g) || []), fermes: [...e.querySelectorAll('svg')].length } : null; });
        dit(r && !r.apercu && !r.carte && /À envoyer/.test(r.texte) && /imprimer/i.test(r.texte) && !erreurs.length, 'Gratuit, Aujourd’hui : le détail net (colis, bordereau), pas d’aperçu', JSON.stringify(r && { a: r.apercu, c: r.carte, t: r.texte.replace(/\n/g, ' ').slice(0, 200) }));
        dit(r && /Inclus dans Pro/.test(r.texte) && !/Vendu[^€]{0,20}\d+[,.]\d\d\s?€/.test(r.texte.replace(/\n/g, ' ')), '  aucune somme : vendu, reçu et bénéfice fermés (« Inclus dans Pro »)', JSON.stringify(r && r.montants));
        await capture(pg, 'nettes-journee-390-gratuit'); await ctx.close();
      });
      await essaie('gratuit, Argent', async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS.gratuit, tab: 'dashboard', vue: 'reglages', largeur: 390, donnees: true });
        const t = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
        const m = (t.match(/\d[\d\s]*(?:[.,]\d+)?\s?€/g) || []).filter((x) => !/^(0|9,99|19,99|24,99)\s?€/.test(x.trim()));
        dit(/Pro/.test(t) && m.length === 0, 'Gratuit, Argent : l’offre à la place, aucun montant à lui', JSON.stringify({ m, t: t.replace(/\n/g, ' ').slice(0, 160) }));
        await capture(pg, 'nettes-argent-390-gratuit'); await ctx.close();
      });
      // (2 janv. 2027) La contre-épreuve des couches : qui a le droit de lire garde sa recherche NETTE, sans carte (sinon « tout flouter » serait vert).
      // `ancien` : résilié AUJOURD'HUI, ses lignes d'avant la fin restent nettes dans Ventes (20 déc., CGV).
      for (const plan of ['actif', 'gratuit']) await essaie('recherche nette ' + plan, async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS[plan], tab: 'ventes', vue: 'reglages', largeur: 1512, donnees: true });
        await pg.locator('.n-laterale').getByText('Chercher', { exact: true }).first().click({ timeout: 5000 }); await pg.waitForTimeout(900);
        await pg.locator('input:focus').fill('asics', { timeout: 5000 }); await pg.waitForTimeout(1500);
        const r = await pg.evaluate(() => { const c = document.querySelector('.vrm-global-search'); return { c: !!c, asics: ((c && c.innerText) || '').match(/Asics/g)?.length || 0, floutes: c ? c.querySelectorAll('[data-apercu-floute]').length : -1, carte: !!document.querySelector('[data-carte-apercu]') }; });
        dit(r.c && r.asics > 0 && r.floutes === 0 && !r.carte, `${plan} : sa recherche reste nette et utilisable, aucune carte`, JSON.stringify(r)); await ctx.close();
      });
      await essaie('ancien abonné, lignes d’avant la fin', async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: { ...ETATS.expire, finAncien: new Date(Date.now() - 36e5).toISOString() }, tab: 'ventes', vue: 'reglages', largeur: 1512, donnees: true });
        await pg.locator('[data-attente-ecran="ventes"] [data-colis-onglet-choix="toutes"]:visible').first().click({ timeout: 5000 }); await pg.waitForTimeout(1500);
        const r = await pg.evaluate(() => { const e = document.querySelector('[data-attente-ecran="ventes"]'); const l = [...e.querySelectorAll('[data-apercu-rang]')]; return { n: l.length, nettes: l.filter((x) => !x.hasAttribute('data-apercu-floute') && !x.querySelector('[data-apercu-floute]') && !x.closest('[data-apercu-floute]')).length, carte: !!document.querySelector('[data-carte-apercu]') }; });
        dit(r.n > 0 && r.nettes > 0 && r.carte, 'ancien abonné : ses ventes d’avant la fin restent lisibles (CGV), la carte avec', JSON.stringify(r)); await capture(pg, 'nettes-ancien-1512'); await ctx.close();
      });
      await essaie('starter, Ventes', async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { abo: ETATS.starter, tab: 'ventes', vue: 'reglages', largeur: 1512, donnees: true });
        const sx = secretsDe(await exemple(false));
        const r = await pg.evaluate((sx) => { const m = document.querySelector('.vrm-main') || document.body, t = m.innerText; return { monte: !!document.querySelector('[data-attente-ecran="ventes"]'), donnees: sx.filter((x) => t.includes(x) && !/^vendeuse_/.test(x)).slice(0, 5), carte: !!document.querySelector('[data-carte-apercu]'), t: t.replace(/\n/g, ' ').slice(0, 200), deborde: document.documentElement.scrollWidth - innerWidth }; }, sx);
        dit(!r.monte && /dans l’extension/.test(r.t) && !r.donnees.length && !r.carte && r.deborde <= 0 && !erreurs.length, 'Starter, Ventes : « Ton VRM est dans l’extension », l’écran n’est pas monté, aucune carte « a pris fin »', JSON.stringify(r));
        await capture(pg, 'nettes-ventes-1512-starter'); await ctx.close();
      });
    }
    if (veut('parametres')) {
    await essaie('aperçu : Paramètres', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.expire, tab: 'settings', donnees: true });
      const q = await lirePage(pg);
      const c = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-carte-apercu]'), apercu: !!document.querySelector('[data-apercu]') }));
      dit(q.etat === 'expire' && /a pris fin/.test(q.texte) && /rien n’est supprimé/.test(q.texte) && q.boutons.some((x) => /^Reprendre et payer$/.test(x)) && !c.apercu && !c.carte,
        'Paramètres → Abonnement reste NET (de quoi reprendre) : « a pris fin », « Reprendre et payer » (30 déc., L221-14)', `${q.etat} · ${q.boutons.join(' · ')} · ${JSON.stringify(c)}`);
      await capture(pg, 'apercu-abonnement-1512');
      await ctx.close();
    });
    await essaie('expiré sans 027', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.expireSans027, tab: 'dashboard', vue: 'reglages' });
      const p = await lirePage(pg);
      dit(p.porte && !p.bandeau, 'la base ferme aussi la lecture (027 pas passée) : la porte, jamais une app vide', `porte=${p.porte}`);
      await ctx.close();
    });
    }

    if (veut('etats')) {
    console.log('\n── Les autres états');
    for (const [nom, fin, verifie] of [
      ['actif', 'actif', (p) => new RegExp(String.raw`Abonné · ${PX.PRO.virgule}`).test(p.texte) && /Prochain prélèvement le/.test(p.texte) && p.boutons.includes('Résilier') && p.boutons.some((x) => /carte/i.test(x))],
      ['resilie', 'resilie', (p) => /Fin le/.test(p.texte) && /aucun autre prélèvement/.test(p.texte) && p.boutons.some((x) => /Reprendre/.test(x)) && !p.boutons.includes('Résilier')],
      ['impaye', 'impaye', (p) => /n['’]est pas passé/.test(p.texte) && p.boutons.some((x) => /Mettre à jour ma carte/.test(x))],
      ['stripeAbsent', 'non-branche', (p) => /pas encore ouvert/.test(p.texte) && p.boutons.length === 0],
    ]) {
      await essaie(nom, async () => {
        const { ctx, pg } = await ouvrir(nav, { abo: ETATS[nom], largeur: nom === 'actif' ? 390 : 1512 });
        const p = await lirePage(pg);
        dit(p.fin === fin && verifie(p), `${nom} → « ${fin} »`, `${p.fin} · ${p.boutons.join(' · ')} · ${p.texte.replace(/\n/g, ' ').slice(0, 140)}`);
        if (nom === 'actif') { dit(p.deborde <= 0, '  390 px : rien ne déborde', String(p.deborde)); await capture(pg, 'actif-390'); }
        if (nom === 'stripeAbsent') await capture(pg, 'stripe-absent-1512');
        await ctx.close();
      });
    }
    await essaie('résilier en 2 clics', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.actif });
      await pg.locator('[data-abonnement] button', { hasText: /^Résilier$/ }).first().click(); await pg.waitForTimeout(500);
      const conf = await pg.locator('button', { hasText: 'Garder mon abonnement' }).count();
      dit(conf > 0, 'clic 1 : la rangée « Résilier » ouvre la confirmation (clic 2) — rien ne part avant');
      await ctx.close();
    });
    }
    if (veut('neuf')) {
    // (12 nov.) LE COMPTE NEUF VOIT L'OFFRE D'ESSAI : « Tu vends quoi ? » (et le parcours d'arrivée) d'abord, en
    // plein écran ; « Plus tard » s'y trouve toujours, et l'offre « 7 jours gratuits » est alors à portée de doigt.
    for (const largeur of [390, 1512]) {
      await essaie('compte neuf ' + largeur, async () => {
        const { ctx, pg, appels } = await ouvrir(nav, { abo: { ...base, essaiDispo: true, offres: OUVERTES }, largeur, nouveau: true });
        // (2 janv. 2027, banc remis à l'heure) Depuis le 15 nov. le PARCOURS D'UN NOUVEAU (src/parcoursNouveau/) remplace « Tu vends quoi ? » à
        // l'arrivée, et depuis le 22 déc. cette question ne s'ouvre plus seule. La règle jugée n'a pas bougé : l'arrivée d'abord, écartable.
        const arrivee = pg.locator('[data-parcours-nouveau], [data-pps-sites]');
        await arrivee.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
        const la = await arrivee.count();
        dit(la > 0, `${largeur} px : compte neuf ⇒ le parcours d’arrivée d’abord`);
        await capture(pg, `compte-neuf-arrivee-${largeur}`);
        if (la) {   // son accueil (src/premiersPas/AccueilSites.jsx), « Passer », puis le parcours lui-même, « Plus tard »
          for (const sel of ['[data-pps-passer]:visible', '[data-pn-plus-tard]:visible']) { const b = pg.locator(sel).first(); await b.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {}); if (await b.count()) { await b.click({ timeout: 5000 }); await pg.waitForTimeout(600); } } await arrivee.first().waitFor({ state: 'detached', timeout: 15000 }).catch(() => {}); }
        dit((await arrivee.count()) === 0, `${largeur} px : « Passer » et « Plus tard » l’écartent`);
        // (20 déc., offres 10/15/20) L'essai est SANS CARTE : son propre bouton (`data-essai-sans-carte`), à côté de « S'abonner ».
        const offre = pg.locator('[data-abonnement] [data-essai-sans-carte]');
        await offre.first().waitFor({ state: 'visible', timeout: 8000 });
        await offre.first().scrollIntoViewIfNeeded();
        const r = await pg.evaluate(() => { const b = document.querySelector('[data-abonnement] [data-essai-sans-carte]'); const x = b.getBoundingClientRect(); const dessus = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return { texte: (document.querySelector('[data-abonnement]') || {}).innerText || '', libre: !!dessus && (dessus === b || b.contains(dessus)), h: x.height }; });
        dit(/3 jours|gratuit/i.test(r.texte) && r.libre && r.h >= 44, `${largeur} px : puis l’offre d’essai est visible et touchable (rien ne la recouvre)`, JSON.stringify(r));
        dit(appels.every((a) => a.mode !== 'checkout' && a.mode !== 'essai'), `${largeur} px : rien ne part (ni paiement ni essai) sans son clic`);
        await capture(pg, `compte-neuf-${largeur}`);
        // (21 déc.) les trois offres, en entier (à REGARDER, §6.2)
        await pg.locator('[data-abonnement]').first().screenshot({ path: path.join(CAPTURES, `offres-${largeur}.png`) }).catch(() => {});
        await ctx.close();
      });
    }

    }
    if (veut('parrainage')) {
    console.log('\n── Le parrainage');
    for (const [largeur, sombre] of [[1512, false], [390, true]]) {
      await essaie('parrainage ' + largeur, async () => {
        // (4 déc., A4) Le parrainage a SON écran (`?tab=parrainage`, src/parrainage/EcranParrainage.jsx) : plus dans Abonnement.
        const { ctx, pg, appels } = await ouvrir(nav, { abo: ETATS.actif, largeur, sombre, tab: 'parrainage', vue: '' });
        await pg.waitForFunction(() => { const g = document.querySelector('[data-parrainage]'); return g && g.getAttribute('data-parrainage') !== 'lecture'; }, null, { timeout: 10000 }).catch(() => {});
        const r = await pg.evaluate(() => { const g = document.querySelector('[data-parrainage]'); return g ? { etat: g.getAttribute('data-parrainage'), lien: ((g.querySelector('[data-lien-parrainage]') || {}).innerText || '').trim(), t: g.innerText } : null; });
        dit(!!r && r.etat === 'ouvert' && /vrm\.center\/r\/K7MQ4RZP/.test(r.lien), `${largeur} px : l’écran Parrainage montre le lien personnel`, JSON.stringify(r && { ...r, t: r.t.replace(/\n/g, ' ').slice(0, 100) }));
        dit(appels.every((a) => a.m === 'GET'), '  ouvrir la page ne rattache rien (lecture seule)');
        if (largeur === 390) { const d = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); dit(d <= 0, '  390 px : rien ne déborde', String(d)); }
        await pg.locator('[data-parrainage]').scrollIntoViewIfNeeded().catch(() => {});
        await capture(pg, `parrainage-${largeur}${sombre ? '-sombre' : ''}`);
        await ctx.close();
      });
    }
    await essaie('parrainage fermé', async () => {
      const { ctx, pg } = await ouvrir(nav, { abo: ETATS.actif, parrain: { ok: true, installe: true, ouvert: false } });
      dit(!(await pg.evaluate(() => !!document.querySelector('[data-lien-parrainage]'))), 'parrainage éteint : aucun lien promis au vendeur');
      await ctx.close();
    });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e).slice(0, 160)); }
  finally {
    await nav.close(); srv.close();
    console.log(`\n  captures : ${CAPTURES}`);
    console.log(ko ? `\n❌ abonnement-propre (rendu) : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ abonnement-propre (rendu) : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
