require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  Banc de rendu — LE choix de compte (4 déc., lot selecteur-comptes)
//  Julien, écran E-mails à l'ordinateur, filtre des comptes ouvert : « Une liste comme ça n'est pas possible » —
//  un <select> natif de ~22 lignes en vrac (pseudos, adresses iCloud / Gmail / relais Apple, « Compte Vinted · adresse »).
//  Données INVENTÉES (aucune `fx/`), vrai `dist/`, 390 tactile et 1512, clair et sombre.
//  A · E-mails : la route du journal sert 22 adresses à la forme mesurée le 4 déc. (11 reliées à un compte présent,
//      4 à un compte retiré, 7 sans compte — dont une dont la partie locale RESSEMBLE à un pseudo) : le sélecteur
//      s'ouvre (feuille plein écran au téléphone, `FermeAuRetour`), « Tous les comptes » en tête, un groupe Vinted
//      de 11 lignes (chaque compte UNE fois, sous son pseudo, l'adresse en sous-titre, aucun titre en adresse, tri
//      alphabétique), puis « Adresses non reliées » (11 + le geste « Relier »), recherche, cibles ≥ 44, choisir un
//      compte envoie SON adresse à la route.
//  B · Ventes, Achats, Messages, Annonces, Stock : base inventée `_base-volume` à 9 comptes ; le filtre « Compte » de
//      l'écran (bouton du choix, ou filtre du tableau de travail) ouvre LA même liste groupée : un compte une ligne,
//      groupe par site, tri, aucune adresse comme titre.
//  Rouge sur origin/main (le <select> natif, aucune liste groupée). Captures dans CAPTURE_DIR.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 7981);
const CAPT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'banc-choix-compte');
const PARTIES = (process.env.PARTIES || 'A,B').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 24 * 3600e3, user: { id: '22222222-2222-2222-2222-222222222222', email: 'vendeuse@exemple.test' } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 240)); } };
const triFr = (l) => [...l].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true }));
const estAdresse = (t) => /@/.test(String(t || ''));

// ── A · les 22 adresses inventées (forme du journal : { adresse, nom, comptes: [{ id, nom, existe }] }) ──
const PSEUDOS = ['zoe.sneak', 'Alpha_shop', 'bruno-kicks', 'claire75', 'Delta', 'emile_store', 'fanny.v', 'gael', 'hugo_drops', 'ines', 'jules'];
const ADRESSES = [];
PSEUDOS.forEach((p, i) => ADRESSES.push({ adresse: `boite${i}@${['icloud.exemple', 'gmail.exemple', 'privaterelay.appleid.exemple'][i % 3]}`, nom: p, comptes: [{ id: String(3150000000 + i), nom: p, existe: true }] }));
for (let i = 0; i < 4; i++) ADRESSES.push({ adresse: `ancien${i}@privaterelay.appleid.exemple`, nom: 'Compte Vinted', comptes: [{ id: String(3160000000 + i), nom: 'Compte Vinted', existe: false }] });
for (let i = 0; i < 6; i++) ADRESSES.push({ adresse: `libre${i}@exemple.test`, nom: '', comptes: [] });
ADRESSES.push({ adresse: 'zoe.sneak@exemple.test', nom: '', comptes: [] });
const EMAILS = ADRESSES.slice(0, 12).map((a, i) => ({ id: 'email_reception_' + String(i).padStart(4, '0') + 'd'.repeat(60), at: new Date(Date.now() - i * 3600e3).toISOString(), etat: 'integre', type: 'information', subject: 'Message ' + i, from: 'Vinted <no-reply@vinted.fr>', resume: null, pj: 0, adresses: [a.adresse], compte: null, compteAmbigu: false, sourceDate: null }));

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// Ce que montre la feuille ouverte (lu dans le DOM : attributs `data-cc-*` et le texte rendu des rangées).
const LIRE = () => {
  const f = [...document.querySelectorAll('[data-cc]')].find((x) => x.getClientRects().length);
  if (!f) return null;
  const feuille = f.closest('[data-cc-feuille], [data-tt-feuille], .n-tt-deroulant, [role="dialog"]') || f;
  const rect = feuille.getBoundingClientRect();
  const titreDe = (el) => { const t = el.querySelector('.n-rangee-titre'); return t ? t.textContent.trim() : ''; };
  const sousDe = (el) => { const t = el.querySelector('.n-rangee-sous, .n-rangee-sous-titre, [class*="sous"]'); return t ? t.textContent.trim() : ''; };
  const groupes = [...f.querySelectorAll('[data-cc-groupe]')].map((g) => ({
    site: g.getAttribute('data-cc-groupe'),
    lignes: [...g.querySelectorAll('[data-cc-choix], [data-cc-adresse]')].map((el) => ({ cle: el.getAttribute('data-cc-choix') || el.getAttribute('data-cc-adresse'), titre: titreDe(el), sous: sousDe(el), actif: el.getAttribute('data-cc-actif'), connecte: el.getAttribute('data-cc-connecte') === '1', h: el.getBoundingClientRect().height })),
    relier: !!g.querySelector('[data-cc-relier]'),
  }));
  return { groupes, cherche: !!f.querySelector('[data-cc-cherche] input, input[data-cc-cherche]'), h: rect.height, w: rect.width, debord: document.documentElement.scrollWidth > window.innerWidth + 1 };
};
const juger = (nom, L, { site = 'vinted', min = 2 } = {}) => {
  dit(!!L, `${nom} : la liste groupée du choix de compte s'ouvre`);
  if (!L) return;
  const comptes = L.groupes.filter((g) => g.site !== 'tous' && g.site !== 'non-relies');
  dit(L.groupes[0] && L.groupes[0].site === 'tous', `${nom} : « Tous les comptes » en tête`, L.groupes.map((g) => g.site).join(','));
  dit(comptes.some((g) => g.site === site) && comptes.reduce((s, g) => s + g.lignes.length, 0) >= min, `${nom} : un groupe par site (${comptes.map((g) => g.site + ' ' + g.lignes.length).join(' · ')})`);
  const ordre = ['vinted', 'leboncoin', 'vestiaire', 'ebay', 'autre'];
  const idx = comptes.map((g) => ordre.indexOf(g.site));
  dit(idx.every((x, i) => x >= 0 && (i === 0 || x > idx[i - 1])), `${nom} : sites dans l'ordre Vinted · Leboncoin · Vestiaire · eBay`);
  for (const g of comptes) {
    const cles = g.lignes.map((l) => l.cle);
    dit(new Set(cles).size === cles.length, `${nom} · ${g.site} : chaque compte UNE ligne (${cles.length})`);
    const titres = g.lignes.map((l) => l.titre);
    dit(new Set(titres.map((t) => t.toLowerCase())).size === titres.length || g.lignes.some((l) => l.sous), `${nom} · ${g.site} : aucun pseudo répété sans sous-titre`);
    dit(!titres.some(estAdresse), `${nom} · ${g.site} : aucune adresse e-mail comme titre`, titres.filter(estAdresse).join(', '));
    const actifs = g.lignes.filter((l) => !l.connecte && l.actif !== '0').map((l) => l.titre);
    dit(JSON.stringify(actifs) === JSON.stringify(triFr(actifs)), `${nom} · ${g.site} : trié (alphabétique)`, actifs.slice(0, 6).join(', '));
    const pos = g.lignes.map((l) => (l.connecte ? 0 : l.actif === '0' ? 2 : 1));
    dit(pos.every((p, i) => i === 0 || p >= pos[i - 1]), `${nom} · ${g.site} : compte de l'onglet, puis actifs, puis les autres`);
  }
  const petites = L.groupes.flatMap((g) => g.lignes).filter((l) => l.h < 44);
  dit(!petites.length, `${nom} : chaque ligne ≥ 44 px`, petites.slice(0, 3).map((l) => l.titre + ' ' + Math.round(l.h)).join(', '));
  dit(!L.debord, `${nom} : aucun défilement horizontal`);
};

async function contexte(nav, { viewport, tactile, sombre }) {
  const ctx = await nav.newContext({ viewport, hasTouch: tactile, isMobile: tactile, colorScheme: sombre ? 'dark' : 'light', timezoneId: 'Europe/Paris', locale: 'fr-FR' });
  await ctx.addInitScript(([s, sombre]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_bienvenue_vue', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); } catch (_) {} }, [SESSION, sombre]);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  return ctx;
}

async function partieA(nav, viewport, tactile, sombre) {
  const w = viewport.width, nom = `E-mails ${w}-${sombre ? 'sombre' : 'clair'}`;
  const ctx = await contexte(nav, { viewport, tactile, sombre });
  await ctx.route('**/rest/v1/**', (r) => (r.request().method() !== 'GET' ? r.fulfill({ status: 201, contentType: 'application/json', body: '' }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' })));
  const journal = [];
  await ctx.route('**/api/**', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/api/email-rattacher' && u.searchParams.get('mode') === 'journal') {
      const q = Object.fromEntries(u.searchParams.entries()); journal.push(q);
      const l = q.adresse ? EMAILS.filter((e) => e.adresses.includes(q.adresse)) : EMAILS;
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, page: 0, parPage: 20, suite: false, emails: l, compteurs: { sur: l.length, plus: false, integre: l.length, aVerifier: 0, erreur: 0, incompris: 0, parRubrique: { ventes: 0, achats: 0, codes: 0, colis: 0, offres: 0, autres: l.length } }, adresses: ADRESSES }) });
    }
    if (u.searchParams.get('mode') === 'confidentialite') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: SESSION.user.id }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  try {
    await pg.goto(`http://localhost:${PORT}/?tab=emails`, { waitUntil: 'domcontentloaded' });
    await pg.locator('[data-boite-email], [data-boite-pile-tete]').first().waitFor({ timeout: 15000 }).catch(async (e) => { await pg.screenshot({ path: path.join(CAPT, 'echec-' + w + '.png') }); console.log('    url', pg.url(), erreurs.slice(0,3)); throw e; });
    const ouvrir = async () => {
      if (w >= 600) await pg.locator('[data-v2-mail-compte] [data-cc-bouton]').click({ timeout: 4000 });
      else { /* (9 déc., v4 maquette 22) au téléphone, le « ⋯ » est le rond de la barre du haut (`data-v4-plus`) : la MÊME feuille */ await pg.locator('[data-v2-mail-plus]:visible, [data-v4-plus="emails"]:visible').first().click(); await pg.locator('[data-v2-mail-compte-feuille] [data-cc-bouton]').click({ timeout: 4000 }); }
      await pg.waitForFunction(() => [...document.querySelectorAll('[data-cc]')].some((x) => x.getClientRects().length), null, { timeout: 4000 });
      await pg.waitForTimeout(450);
    };
    let ouvert = true;
    await ouvrir().catch(() => { ouvert = false; });
    dit(ouvert, `${nom} : le filtre des comptes est LE choix de compte (pas un <select> natif)`);
    if (!ouvert) return;
    const L = await pg.evaluate(LIRE);
    await pg.screenshot({ path: path.join(CAPT, `emails-${w}-${sombre ? 'sombre' : 'clair'}.png`) });
    juger(nom, L);
    const v = L.groupes.find((g) => g.site === 'vinted') || { lignes: [] };
    dit(v.lignes.length === 11, `${nom} : 11 comptes reliés, chacun UNE fois (${v.lignes.length})`);
    dit(JSON.stringify(v.lignes.map((l) => l.titre)) === JSON.stringify(triFr(PSEUDOS)), `${nom} : sous leur pseudo, dans l'ordre alphabétique`, v.lignes.map((l) => l.titre).join(', '));
    dit(v.lignes.every((l) => estAdresse(l.sous)), `${nom} : l'adresse en petit sous-titre de chaque compte`);
    dit(!v.lignes.some((l) => /Compte Vinted/.test(l.titre)), `${nom} : aucun « Compte Vinted » parmi les comptes`);
    const nr = L.groupes.find((g) => g.site === 'non-relies');
    dit(!!nr && L.groupes[L.groupes.length - 1] === nr, `${nom} : « Adresses non reliées » en bas, à part`);
    dit(!!nr && nr.lignes.length === 11 && nr.relier, `${nom} : 11 adresses non reliées et le geste « Relier »`, nr ? nr.lignes.length + ' · relier ' + nr.relier : '');
    dit(!!nr && nr.lignes.some((l) => l.titre === 'zoe.sneak@exemple.test'), `${nom} : l'adresse qui ressemble à « zoe.sneak » n'est PAS reliée à ce compte (identité seulement)`);
    dit(L.cherche, `${nom} : la recherche (22 lignes ≥ 8)`);
    if (w < 600) dit(L.h >= 844 * 0.85, `${nom} : feuille plein écran au téléphone (${Math.round(L.h)} px)`);
    // Recherche
    await pg.locator('[data-cc-cherche] input, input[data-cc-cherche]').first().fill('EMILE');
    await pg.waitForTimeout(250);
    const L2 = await pg.evaluate(LIRE);
    const n2 = L2 ? L2.groupes.flatMap((g) => g.lignes).length : -1;
    dit(n2 === 1, `${nom} : « EMILE » trouve emile_store seul (${n2})`);
    await pg.locator('[data-cc-cherche] input, input[data-cc-cherche]').first().fill('');
    await pg.waitForTimeout(200);
    // Choisir un compte ⇒ SON adresse part à la route.
    const avant = journal.length;
    await pg.locator('[data-cc-feuille] [data-cc-choix="vinted:3150000005"] button').click();
    await pg.waitForFunction((n) => true, avant);
    await pg.waitForTimeout(900);
    const q = journal.slice(avant).find((x) => x.adresse);
    dit(!!q && q.adresse === ADRESSES[5].adresse, `${nom} : choisir « emile_store » filtre sur SON adresse`, q ? q.adresse : 'aucune lecture filtrée');
    const libelle = await pg.locator(w >= 600 ? '[data-v2-mail-compte] [data-cc-bouton]' : '[data-cc-bouton]').first().getAttribute('data-cc-bouton').catch(() => '');
    dit(libelle === ADRESSES[5].adresse, `${nom} : le bouton dit le compte choisi`, libelle);
    if (w < 600) {
      // FermeAuRetour : le geste « retour » ferme la feuille.
      await ouvrir().catch(() => {});
      await pg.evaluate(() => history.back());
      await pg.waitForTimeout(700);
      const encore = await pg.evaluate(() => [...document.querySelectorAll('[data-cc]')].some((x) => x.getClientRects().length));
      dit(!encore, `${nom} : le geste « retour » ferme la feuille (FermeAuRetour)`);
    }
    dit(!erreurs.length, `${nom} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
  } finally { await ctx.close(); }
}

// ── B · les autres écrans : base inventée au volume (9 comptes Vinted) ──
let base = null, repondre = null;
const ECRANS = (process.env.ECRANS || 'ventes,achats,messages,annonces,garage').split(',');
const LENTE = Number(process.env.LECTURE_LENTE || 0);
async function partieB(nav, viewport, tactile, sombre) {
  if (!base) { const m = require(path.join(__dirname, '_base-volume.cjs')); base = m.fabriquer({ comptes: 9 }); repondre = m.repondre; }
  const w = viewport.width;
  const ctx = await contexte(nav, { viewport, tactile, sombre });
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    const h = await rq.allHeaders();
    // `LECTURE_LENTE=ms` : les achats lus en retard (un runner chargé) — le cas qui faisait tomber « achats 1512 » en CI.
    if (LENTE && /orders_purchased/.test(decodeURIComponent(rq.url()))) await new Promise((r) => setTimeout(r, LENTE));
    const rep = repondre(rq.url(), h.range, base);
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { ok: true };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
  try {
    for (const ecran of ECRANS) {
      const nom = `${ecran} ${w}-${sombre ? 'sombre' : 'clair'}`;
      await essaie(nom, async () => {
        const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
        try {
          await pg.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
          // Ventes : le filtre « Compte » est celui de la vue « Toutes » (À envoyer est la liste du jour, sans filtre).
          if (ecran === 'ventes') { await pg.getByText(/^Toutes$/).first().click({ timeout: 30000 }).catch(() => {}); }
          // Le filtre « Compte » de l'écran : le bouton du choix de compte, ou le filtre du tableau de travail.
          // (6 déc., reprise #1729) Ventes, Messages et Annonces ont depuis le 5 déc. la rangée « Plateformes · Comptes » de main
          // (`BarreSitesComptes`, choix multiples) : leur choix de compte est SON bouton « Comptes » — jugé à part (FSC ci-dessous).
          const SEL = '[data-cc-bouton], [data-tt-ouvre="filtre:compte"], [data-fsc-ouvrir="comptes"]';
          // (9 déc., v4 — maquettes 02/03/24) Annonces au téléphone : « Compte » est une rangée de la feuille Filtres (rond de la tête) ;
          // on ouvre d'abord la feuille. Le chemin change, rien de ce qui est jugé ensuite ne change.
          if (ecran === 'annonces') { await pg.waitForTimeout(1500); const vu = await pg.evaluate((s) => [...document.querySelectorAll(s)].some((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0), SEL);
            if (!vu) { const r = await pg.$('[data-ad-v4-rond-filtres]'); if (r && await r.isVisible()) { await r.click().catch(() => {}); await pg.waitForTimeout(700); } }
            // (20 déc., train 4 — onglets-sites, audit de design §1.6) Au téléphone, les sites et les comptes sont UNE puce en tête des
            // statuts (`data-fsc-fusion`) : « Comptes › » est une rangée de SA feuille. On l'ouvre ; ce qui est jugé ensuite ne change pas.
            const vu2 = await pg.evaluate((s) => [...document.querySelectorAll(s)].some((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0), SEL);
            if (!vu2) { const f = pg.locator('[data-fsc-fusion]:visible').first(); if (await f.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false)) { await f.click().catch(() => {}); await pg.waitForTimeout(800); } } }
          // (20 déc., train 4 — onglets-sites §1.6) Ventes au téléphone : même puce unique sites + comptes (`data-fsc-fusion`) — « Comptes › »
          // est une rangée de SA feuille ; on l'ouvre comme pour Annonces, ce qui est jugé ensuite ne change pas.
          if (ecran === 'ventes' && w < 600) { const vu3 = await pg.evaluate((s) => [...document.querySelectorAll(s)].some((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0), SEL);
            if (!vu3) { const f = pg.locator('[data-fsc-fusion]:visible').first(); if (await f.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false)) { await f.click().catch(() => {}); await pg.waitForTimeout(800); } } }
          // (9 déc., v4 maquette 19) Messages au téléphone : la rangée « Plateformes · Comptes » est dans la feuille du rond « ⋯ » de la barre.
          if (ecran === 'messages' && w < 600) { const plus = pg.locator('[data-v4-plus="messages"]'); if (await plus.first().waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false)) { const deja = await pg.evaluate((s) => [...document.querySelectorAll(s)].some((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0), SEL); if (!deja) { await pg.waitForFunction(() => document.querySelectorAll('[data-fils-tous] button[data-fil]').length > 0, null, { timeout: 30000 }).catch(() => {}); await plus.first().click(); await pg.waitForTimeout(500); } } }
          // (17 déc., banc durci — CI de #2133, #2142, #2080 : « achats 1512 — elementHandle.click: Timeout 8000ms exceeded ») LA
          // CAUSE : Achats tient la place de sa rangée « Plateformes · Comptes » sans la montrer tant que ses nombres ne sont pas lus
          // (`data-fsc-attente` ⇒ `visibility: hidden`, 20 s au plus, src/natif/FiltrePlateformes.jsx — « rien ne bouge »). Le banc
          // comptait un bouton « visible » par ses rectangles (un bouton caché en a) puis touchait au bout de 0,8 s : sur un runner
          // chargé la lecture dépasse 17 s et les deux essais de 8 s tombaient dans l'attente. Désormais le banc attend l'état
          // VRAIMENT prêt (montré, touchable, au-dessus à son centre une fois amené à l'écran), jamais un délai fixe (§6.5) ; au
          // téléphone, Achats en vitrine range la rangée dans son « ⋯ » : on l'ouvre. Un échec dit ce qu'il a vu.
          const ETAT = (s) => {
            const vus = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0);
            const dire = (x) => { const cs = getComputedStyle(x); const r = x.getBoundingClientRect();
              const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return { vis: cs.visibility, pe: cs.pointerEvents, attente: !!x.closest('[data-fsc-attente]'), inerte: !!x.closest('[inert], [hidden], [aria-hidden="true"]'), dansEcran: r.top >= 0 && r.bottom <= innerHeight,
                dessus: !h ? 'rien' : h === x || x.contains(h) ? 'lui' : String(h.className || h.tagName).slice(0, 40), dis: !!x.disabled }; };
            const etats = vus.map(dire);
            const k = etats.findIndex((e) => e.vis === 'visible' && e.pe !== 'none' && !e.inerte && !e.dis);
            return { n: vus.length, pret: k >= 0, k, etats: etats.slice(0, 3) };
          };
          const attendrePret = (ms) => pg.waitForFunction(({ src, s }) => (new Function('return ' + src)())(s).pret, { src: ETAT.toString(), s: SEL }, { timeout: ms }).then(() => true).catch(() => false);
          // Achats montre sa rangée au plus tard 20 s après l'ouverture : 30 s couvrent la règle de l'app sans deviner un délai.
          // (29 déc.) Annonces au téléphone DANS L'ESPACE d'un site (27 déc., capture de Julien : la puce « Vinted ⌄ » poussait « Toutes » hors
          // de l'écran ⇒ elle se tait, src/natif/ecrans/Annonces.jsx `dansEspace`) : les comptes sont les puces de la section « Compte » de
          // la feuille Filtres (`data-af-comptes`, src/natif/ecrans/AnnoncesFacettes.jsx). Même garantie, jugée sur elles : montrées et
          // touchables, chaque compte une fois, aucun titre en adresse e-mail, et le toucher CHOISIT le compte (aria-pressed).
          if (ecran === 'annonces' && w < 600) {
            const PUCES = '[data-af-comptes] button.flt-compte';   // (31 déc., v19-annonces, « ces filtres ne sont vraiment pas beaux » : un compte par ligne, src/filtres/pieces.jsx ; docs/passation/2026-12-31-annonces*.md)
            const lireP = () => pg.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility === 'visible' && !x.closest('[inert], [hidden]'))
              .map((x) => ({ t: ((x.querySelector('.n-af-puce-t') || x).childNodes[0] || {}).textContent || '', on: x.getAttribute('aria-pressed') })), PUCES);
            const attP = (ms) => pg.waitForFunction((s) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).length >= 2, PUCES, { timeout: ms }).then(() => true).catch(() => false);
            let vuesP = await attP(8000);
            // Le rond touché pendant le chargement (1,5 s) peut n'avoir rien ouvert : feuille fermée ⇒ on le retouche une fois, l'écran prêt.
            if (!vuesP) { const r = pg.locator('[data-ad-v4-rond-filtres]:visible').first(); if (await r.count()) { await r.click().catch(() => {}); vuesP = await attP(20000); } }
            const aSel = await pg.evaluate(() => !![...document.querySelectorAll('[data-cc-bouton], [data-tt-ouvre="filtre:compte"], [data-fsc-ouvrir="comptes"]')].find((x) => x.getClientRects().length));
            if (vuesP && !aSel) {
              const P0 = await lireP();
              dit(P0.length >= 2 && P0.every((x) => x.on === 'false'), `${nom} : un filtre de compte visible et touchable (Filtres · Compte, aucun choisi d'office)`, JSON.stringify(P0));
              dit(new Set(P0.map((x) => x.t.trim())).size === P0.length, `${nom} : chaque compte une fois`, JSON.stringify(P0.map((x) => x.t)));
              dit(P0.every((x) => x.t.trim() && !/@/.test(x.t)), `${nom} : aucun titre en adresse e-mail`, JSON.stringify(P0.map((x) => x.t)));
              await pg.locator(PUCES).first().click();
              await pg.waitForTimeout(300);
              const P1 = await lireP();
              dit(P1.length === P0.length && P1[0].on === 'true' && P1.slice(1).every((x) => x.on === 'false'), `${nom} : toucher un compte le choisit, lui seul`, JSON.stringify(P1));
              await pg.screenshot({ path: path.join(CAPT, `${ecran}-${w}-${sombre ? 'sombre' : 'clair'}.png`) });
              dit(!erreurs.length, `${nom} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
              return;
            }
          }
          let trouve = await attendrePret(ecran === 'achats' && w < 600 ? 8000 : 30000);
          if (!trouve && ecran === 'achats' && w < 600) {
            // Le « ⋯ » de la tête (v4 : `data-n-coque-plus`, qui ouvre la feuille d'Achats ; ancien : `data-v4-plus`).
            const plus = pg.locator('[data-v4-plus="achats"]:visible, [data-n-coque-plus]:visible').first();
            if (await plus.count()) { await plus.click(); trouve = await attendrePret(30000); }
          }
          const vu = await pg.evaluate(({ src, s }) => (new Function('return ' + src)())(s), { src: ETAT.toString(), s: SEL });
          dit(trouve, `${nom} : un filtre de compte visible et touchable`, trouve ? '' : `vu : ${JSON.stringify(vu)} (caché = la rangée attend ses nombres ; « dessus » = ce qui le couvre)`);
          if (!trouve) { await pg.screenshot({ path: path.join(CAPT, `sans-${ecran}-${w}.png`) }); return; }
          // (10 déc.) Le bouton relu AU MOMENT du toucher (un écran qui se re-rend après sa lecture remplace son nœud : « not attached »,
          // CI de #1918 sur Stock) — la règle jugée ensuite est la même.
          // (14 déc., onglets-sites) Le bouton que le doigt PEUT toucher : au téléphone, Annonces porte « Comptes » deux fois (la rangée
          // des sites en haut de la page, et la rangée « Compte » de la feuille Filtres) ; feuille ouverte, celui de la page est sous son
          // voile. On prend celui qui est montré et au-dessus à son centre (`elementFromPoint`), sinon le premier montré.
          const visible = () => pg.evaluateHandle((s) => {
            const vus = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0)
              .filter((x) => { const cs = getComputedStyle(x); return cs.visibility === 'visible' && cs.pointerEvents !== 'none' && !x.closest('[inert], [hidden]'); });
            const dessus = vus.find((x) => { const r = x.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === x || x.contains(h)); });
            return dessus || vus[0];
          }, SEL);
          const toucher = async () => { const b = await visible(); const el = b.asElement(); if (!el) throw new Error('le filtre de compte a disparu avant le toucher'); await el.scrollIntoViewIfNeeded(); await el.click(); return b; };
          let b;
          try { b = await toucher(); } catch (e1) {
            // (24 déc., CI du train ext 19 : « achats 1512 — le filtre de compte a disparu avant le toucher ») MESURÉ : sur un runner
            //   chargé, le clic de Playwright rend « Timeout … stable » alors que le toucher a PORTÉ — la feuille « Comptes » est ouverte
            //   et son voile rend le filtre inerte, d'où le second essai impossible. Feuille de CE filtre ouverte ⇒ le toucher est fait.
            const ouverte = await pg.waitForFunction(() => [...document.querySelectorAll('[data-fsc-feuille="comptes"]')].some((x) => x.getClientRects().length), null, { timeout: 3000 }).then(() => true).catch(() => false);
            if (ouverte) b = await pg.evaluateHandle(() => document.querySelector('[data-fsc-ouvrir="comptes"]'));
            // Re-rendu entre la lecture et le toucher (nœud remplacé) : on attend de nouveau l'état prêt, puis un seul second essai.
            if (!ouverte) { await attendrePret(10000); try { b = await toucher(); } catch (e2) {
              const v = await pg.evaluate(({ src, s }) => (new Function('return ' + src)())(s), { src: ETAT.toString(), s: SEL });
              await pg.screenshot({ path: path.join(CAPT, `toucher-${ecran}-${w}.png`) });
              throw new Error(`le filtre de compte ne se laisse pas toucher : ${String(e2.message).split('\n')[0]} — vu : ${JSON.stringify(v)}`);
            } }
          }
          const fsc = await b.asElement().evaluate((x) => x.hasAttribute('data-fsc-ouvrir'));
          if (fsc) {
            // La feuille se remplit quand les achats sont lus (runner chargé : la rangée se montre au bout de 20 s, la lecture peut
            // arriver après) : on attend les comptes DANS la feuille, au plus 30 s — l'état prêt, pas un délai.
            await pg.waitForFunction(() => [...document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]')].some((x) => x.getClientRects().length), null, { timeout: 30000 }).catch(() => {});
            await pg.waitForTimeout(450);
            const F = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]')].filter((x) => x.getClientRects().length);
              return { cles: r.map((x) => x.getAttribute('data-fsc-compte')), titres: r.map((x) => (x.innerText || '').split('\n')[0].trim()), tous: !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]') }; });
            await pg.screenshot({ path: path.join(CAPT, `${ecran}-${w}-${sombre ? 'sombre' : 'clair'}.png`) });
            dit(F.tous && F.cles.length >= 2, `${nom} : « Comptes » (rangée du 5 déc.) : « Tous les comptes » puis les comptes`, JSON.stringify(F));
            dit(new Set(F.cles).size === F.cles.length, `${nom} : chaque compte une fois`, JSON.stringify(F.cles));
            dit(F.titres.every((t) => t && !/@/.test(t)), `${nom} : aucun titre en adresse e-mail`, JSON.stringify(F.titres));
            dit(!erreurs.length, `${nom} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
            return;
          }
          await pg.waitForFunction(() => [...document.querySelectorAll('[data-cc]')].some((x) => x.getClientRects().length), null, { timeout: 4000 }).catch(() => {});
          await pg.waitForTimeout(450);
          const L = await pg.evaluate(LIRE);
          await pg.screenshot({ path: path.join(CAPT, `${ecran}-${w}-${sombre ? 'sombre' : 'clair'}.png`) });
          juger(nom, L);
          dit(!erreurs.length, `${nom} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
        } finally { await pg.close(); }
      });
    }
  } finally { await ctx.close(); }
}

(async () => {
  fs.mkdirSync(CAPT, { recursive: true });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const sombres = (process.env.SOMBRES || 'clair,sombre').split(',').map((x) => x === 'sombre');
    for (const sombre of sombres) for (const [viewport, tactile] of [[{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false]]) {
      if (PARTIES.includes('A')) await essaie('E-mails ' + viewport.width, () => partieA(nav, viewport, tactile, sombre));
      if (PARTIES.includes('B')) await partieB(nav, viewport, tactile, sombre);
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} choix-compte : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
