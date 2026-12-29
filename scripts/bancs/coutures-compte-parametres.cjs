// ── BANC : LES COUTURES DE « COMPTE ET PARAMÈTRES » (29 déc. 2026, lot coutures-compte-parametres) ─────────────
//        npx vite build && node scripts/bancs/coutures-compte-parametres.cjs [dist]
//        SHOTS=dossier  BANC_PORT=4517  LARGEUR=390|1512  ECRANS=settings,vintedaccounts…  SEUL=E,A,S,M,C,T
// Julien (29 déc.) : « tu regardes absolument toutes les coutures, tout doit être irréprochable » — après une tuile eBay
// qui comptait une fausse vente et ouvrait Vinted. Une COUTURE : un endroit où un écran en passe un autre.
// Données INVENTÉES (dépôt public). Jugé sur les data-* et l'écran monté, jamais un libellé. On TOUCHE réellement :
//  M  Le menu (390 : l'écran Menu ; 1512 : le menu de la carte du compte) : chaque entrée de la zone (Mes comptes, Brancher
//     VRM, Mes sites, Premiers pas, Paramètres, Communauté, Automatismes, L'IA, État des actions, Scanner photo, Une question,
//     E-mails) mène à SON écran (data-ecran) ou ouvre SA feuille — jamais un autre écran, jamais l'espace d'un site.
//     Au téléphone (aucune extension possible), « Automatisations » ouvre l'écran Automatismes : il ne faisait rien (ni feuille, ni toast).
//  C  Paramètres : chaque catégorie s'ouvre (data-categorie-ouverte = son id) ; dans chacune, CHAQUE rangée à chevron fait
//     quelque chose (écran, catégorie, sous-page, feuille, fenêtre) ; « Réglages <site> » ouvre la catégorie de CE site.
//  Z  Aucun chevron mort : aucun chevron dessiné dans une rangée qui ne se touche pas (Paramètres et chaque écran de la zone).
//  T  Chaque interrupteur de Paramètres touché change d'état ET le garde au rechargement (écrit, relu).
//  E  Chaque écran de la zone ouvert par `?tab=` monte (data-ecran) sans erreur de page.
//  A  « Automatismes · N actives » : le Menu (tuile du téléphone, entrée de la colonne) dit le MÊME nombre que Paramètres →
//     Automatisations (data-auto-actives), celui de la règle de l'écran « Automatismes » — fait à la main : offres auto ET paliers
//     allumés = UN groupe (« Offres ») ⇒ 1 (l'ancienne règle du Menu comptait 2).
//  S  État des actions (1512, extension absente) : « Installer l'extension » mène à « Brancher VRM » (data-ecran=extension),
//     jamais à Paramètres à la racine.
require('./_porte-banc.cjs');
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const DIST = process.argv[2] || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4517);
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-coutures-compte-parametres');
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (_) {}

const MAINTENANT = Date.now();
const ilYa = (j) => new Date(MAINTENANT - j * 86400000).toISOString();
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() },
  { id: 2, vinted_user_id: '222', login: 'second_banc', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() },
];
const LIGNES0 = () => [
  { id: 'harvest_111_listings', data: { capturedAt: new Date(MAINTENANT - 60000).toISOString(), payload: { items: [{ id: 55101, title: 'Nike Air Max 90 taille 42', price: { amount: '80.00', currency_code: 'EUR' } }] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: new Date(MAINTENANT).toISOString(), payload: { my_orders: [{ transaction_id: 9101, conversation_id: 19101, title: 'Nike Air Max 90 taille 42', price: { amount: '80.00', currency_code: 'EUR' }, status: 'Commande finalisée', date: ilYa(3) }] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: new Date(MAINTENANT).toISOString(), payload: { my_orders: [] } } },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
// Une page TOMBÉE (la mémoire de la machine des bancs est partagée : le noyau tue un onglet) n'est pas un défaut de l'app : le
// contrôle est rejoué (deux fois au plus) sur une page neuve ; il rapporte KO s'il retombe.
let REPRISE = null;
const essaie = async (nom, f) => { for (let k = 0; k < 3; k++) { try { await f(); return; } catch (e) { const m = String(e && e.message); if (k < 2 && /crash|closed|Timeout 30000ms exceeded/i.test(m) && REPRISE) { console.log('…   ' + nom + ' : page tombée, rejoué'); await REPRISE().catch(() => {}); continue; } dit(false, nom + ' — le contrôle a pu s’exécuter', m.split('\n')[0].slice(0, 200)); return; } } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = new Date(MAINTENANT).toISOString(); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

// UNE base par contexte : ce qu'on écrit est relu (les interrupteurs gardent leur état au rechargement).
async function preparer(b, vp, theme) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: theme, reducedMotion: 'reduce', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const BASE = new Map(LIGNES0().map((r) => [r.id, r]));
  BASE.set('main', { id: 'main', data: { vinted_dark: theme === 'dark', vinted_offres_auto: true, vinted_offres_paliers: { actif: true } } });
  const errs = [];
  await ctx.addInitScript((sombre) => { try { if (!sessionStorage.getItem('banc_init')) { sessionStorage.setItem('banc_init', '1'); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); localStorage.setItem('vinted_dark', JSON.stringify(sombre)); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); localStorage.setItem('vinted_offres_auto', 'true'); localStorage.setItem('vinted_offres_paliers', JSON.stringify({ actif: true })); } } catch (_) {} }, theme === 'dark');
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/rpc\//.test(u)) return j([]);
    if (req.method() !== 'GET') {
      if (/\/rest\/v1\/app_data/.test(u)) {
        let corps = null; try { corps = JSON.parse(req.postData() || 'null'); } catch (_) {}
        const eq = /id=eq\.([^&]*)/.exec(u);
        for (const r of [].concat(corps || [])) {
          const id = (r && r.id) || (eq && eq[1]); if (!id || !r || typeof r.data !== 'object') continue;
          BASE.set(id, { id, data: r.data });
        }
      }
      return j([]);
    }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const ROWS = [...BASE.values()];
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map((r) => projette(r, sel))); }
    return j([]);
  });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  const fenetres = [];
  // Une page qui tombe (mémoire de la machine partagée) est remplacée : le contrôle suivant repart d'une page neuve.
  const S = { pg: null, crash: 0 };
  const neuve = async () => { try { if (S.pg && !S.pg.isClosed()) S.pg.close().catch(() => {}); } catch (_) {} S.pg = await ctx.newPage(); S.pg.on('pageerror', (e) => errs.push(e.message)); S.pg.on('crash', () => { S.crash++; S.tombee = true; }); S.tombee = false; return S.pg; };
  ctx.on('page', (p) => { if (p === S.pg || S.ouvre) return; fenetres.push(p.url()); p.close().catch(() => {}); });
  S.ouvre = true; await neuve(); S.ouvre = false;
  S.assure = async () => { if (S.tombee || S.pg.isClosed()) { S.ouvre = true; await neuve(); S.ouvre = false; } return S.pg; };
  return { ctx, S, errs, fenetres };
}
const URL0 = (q) => `http://localhost:${PORT}/${q ? '?' + q : ''}`;
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png'), timeout: 20000 }).catch(() => {});
const attendreEcran = (pg, re) => pg.waitForFunction((s) => { const m = document.querySelector('.vrm-main'); const d = m && m.getAttribute('data-ecran'); return d && new RegExp(s).test(d) ? d : null; }, re, { timeout: 30000 }).then((h) => h.jsonValue()).catch(() => null);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// Une page figée ne fige pas le banc : chaque lecture a son délai (la machine des bancs est partagée).
const delai = (p, ms, quoi) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('délai dépassé : ' + quoi)), ms))]);

// L'empreinte de ce que montre la page : l'écran, l'adresse, la catégorie et la sous-page de Paramètres, les feuilles ouvertes.
const empreinte = (pg) => delai(pg.evaluate(() => {
  const vis = (el) => !!(el && el.getClientRects().length);
  const m = document.querySelector('.vrm-main');
  const p = document.querySelector('[data-parametres]');
  const feuilles = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],[data-feuille],[data-n-feuille]')].filter(vis).length;
  const esp = document.querySelector('[data-espace-site],[data-bandeau-espace]');
  return {
    ecran: m ? m.getAttribute('data-ecran') : null,
    q: location.search,
    cat: p ? p.getAttribute('data-categorie-ouverte') : null,
    sous: p ? p.getAttribute('data-sous-ecran-ouvert') : null,
    panneaux: [...document.querySelectorAll('[data-sous-panneau]')].filter(vis).map((e) => e.getAttribute('data-sous-panneau')).join(','),
    feuilles,
    // un geste refusé (extension absente) DIT pourquoi par un toast : c'est une réponse, pas un toucher mort
    toasts: (document.querySelector('.vrm-toasts') || { children: [] }).children.length,
    espace: (document.querySelector('.vrm-main[data-espace-site]') || {}).getAttribute ? document.querySelector('.vrm-main').getAttribute('data-espace-site') : null,
    h: (document.querySelector('[data-tete-native] h1, h1') || {}).textContent || '',
  };
}), 20000, 'empreinte');
const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Les chevrons MORTS : un chevron dessiné dont aucun ancêtre ne se touche.
const chevronsMorts = (pg) => delai(pg.evaluate(() => {
  const vis = (el) => !!(el && el.getClientRects().length);
  const out = [];
  for (const c of document.querySelectorAll('.n-rangee-chevron, .vrm-set-chev, .n-groupe-fleche')) {
    if (!vis(c)) continue;
    const t = c.closest('button, a[href], [role="button"], [role="link"], label, [onclick]');
    const r = c.closest('.n-rangee');
    const touchable = t || (r && r.hasAttribute('data-n-touche'));
    if (!touchable) {
      const porteur = c.closest('[data-reglage-id],[data-n-plus-entree],.n-rangee,.vrm-set-ligne') || c.parentElement;
      const att = porteur ? [...porteur.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + (a.value ? '=' + a.value : '')).slice(0, 3).join(' ') : '';
      out.push(att || (porteur && porteur.className) || '?');
    }
  }
  return out;
}), 20000, 'chevrons');

// Les rangées à chevron de la page de Paramètres ouverte : un sélecteur stable pour chacune.
const rangeesAChevron = (pg) => delai(pg.evaluate(() => {
  const vis = (el) => !!(el && el.getClientRects().length);
  const racine = document.querySelector('[data-parametres]') || document;
  const out = [];
  const vus = new Set();
  for (const c of racine.querySelectorAll('.n-rangee-chevron, .vrm-set-chev')) {
    if (!vis(c)) continue;
    const t = c.closest('button, a[href], [role="button"]'); if (!t || vus.has(t)) continue; vus.add(t);
    if (t.closest('[data-categorie-retour],[data-sous-retour]')) continue;
    const porteur = t.closest('[data-reglage-id]') || t;
    const id = porteur.getAttribute('data-reglage-id');
    let sel = null;
    if (id) sel = `[data-reglage-id="${id}"]`;
    else { const a = [...t.attributes, ...(t.closest('.n-rangee') ? t.closest('.n-rangee').attributes : [])].find((x) => x.name.startsWith('data-') && !/^data-n-/.test(x.name)); if (a) sel = `[${a.name}${a.value ? `="${a.value}"` : ''}]`; }
    if (!sel) continue;
    out.push({ sel, id: id || sel });
  }
  return out;
}), 20000, 'rangées');

// Ce qu'on ne touche pas : ce qui quitte la session (le banc garderait l'écran de connexion) ou efface (une confirmation).
const NE_PAS_TOUCHER = /deconnexion|fermer\b|fermer"|tout-supprimer|corbeille-vider|seDeconnecter/;

async function ouvrirParametres(pg, cat) {
  await pg.goto(URL0('tab=settings'), { waitUntil: 'domcontentloaded' });
  await attendreEcran(pg, '^settings$');
  await pg.waitForSelector('[data-parametres] [data-categorie-ouvrir]', { timeout: 20000 }).catch(() => {});
  await pause(400);
  if (cat) {
    const l = pg.locator(`[data-categorie-ouvrir="${cat}"]`).first();
    if (!(await l.count())) return false;
    await l.scrollIntoViewIfNeeded().catch(() => {});
    await l.click({ timeout: 5000 }).catch(() => {});
    await pg.waitForFunction((c) => { const p = document.querySelector('[data-parametres]'); return p && p.getAttribute('data-categorie-ouverte') === c; }, cat, { timeout: 5000 }).catch(() => {});
    await pause(300);
  }
  return true;
}

// Les entrées de la zone dans le menu, et où chacune doit mener (écran monté, ou une feuille).
const ENTREES_MENU = {
  vintedaccounts: { ecran: '^vintedaccounts$' }, extension: { ecran: '^extension$' }, messites: { ecran: '^messites$' }, premierspas: { ecran: '^premierspas$' },
  settings: { ecran: '^settings$' }, communaute: { ecran: '^communaute$' }, ia: { ecran: '^ia$' }, emails: { ecran: '^emails$' },
  adistance: { ecran: '^adistance$' }, parrainage: { ecran: '^settings$' },
  'automatisations-ext': { feuille: true }, 'etat-actions': { feuille: true }, 'scanner-filigrane': { feuille: true }, 'scanner-colis': { feuille: true }, question: { feuille: true },
};
const SEUL = process.env.SEUL ? process.env.SEUL.split(',') : null; const fait = (x) => !SEUL || SEUL.includes(x);   // SEUL=A,M : ces parties seules
const ECRANS = (process.env.ECRANS ? process.env.ECRANS.split(',') : ['settings', 'vintedaccounts', 'extension', 'messites', 'premierspas', 'communaute', 'ia', 'automatisations', 'emails', 'adistance', 'connexions']);

async function main() {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [vp, theme] of [[{ width: 390, height: 844 }, 'dark'], [{ width: 1512, height: 950 }, 'light']].filter(([v]) => !process.env.LARGEUR || String(v.width) === process.env.LARGEUR)) {
      const T = `${vp.width}px ${theme === 'dark' ? 'sombre' : 'clair'}`;
      const doigt = vp.width < 600;
      const { ctx, S, errs, fenetres } = await preparer(b, vp, theme);
      let pg = S.pg; const assure = async () => { pg = await S.assure(); return pg; };
      REPRISE = async () => { S.tombee = true; await assure(); };
      const toucher = async (loc) => { await loc.scrollIntoViewIfNeeded().catch(() => {}); if (doigt) await loc.tap({ timeout: 5000 }); else await loc.click({ timeout: 5000 }); };

      // ── E · chaque écran de la zone monte ; Z · aucun chevron mort ─────────────────────
      for (const e of (fait('E') ? ECRANS : [])) await essaie(`E ${T} ${e}`, async () => {
        const n0 = errs.length;
        await assure(); await pg.goto(URL0('tab=' + e), { waitUntil: 'domcontentloaded' });
        const d = (await attendreEcran(pg, '^' + e + '$')) || (await attendreEcran(pg, '.'));
        await pause(1200);
        dit(d === e, `E ${T} · ?tab=${e} monte SON écran`, `data-ecran=${d}`);
        dit(errs.length === n0, `E ${T} · ${e} : aucune erreur de page`, errs.slice(n0).join(' | ').slice(0, 300));
        const morts = await chevronsMorts(pg);
        dit(!morts.length, `Z ${T} · ${e} : aucun chevron mort`, morts.join(' ; '));
        await shot(pg, `${vp.width}-${theme}-ecran-${e}`);
      });

      // ── A · « Automatismes · N actives » : une règle, le même nombre au Menu et dans Paramètres ───────────────
      if (fait('A')) await essaie(`A ${T}`, async () => {
        const ATTENDU = '1';   // offres auto + paliers = le groupe « Offres » allumé (les autres groupes : favoris pas su, baisse et après-vente éteints/pas lus)
        await assure(); await ouvrirParametres(pg);
        const lireP = () => pg.evaluate(() => { const a = document.querySelector('[data-parametres] [data-auto-actives]'); return a ? a.getAttribute('data-auto-actives') : null; }).catch(() => null);
        let p = await lireP();
        if (p == null) { await ouvrirParametres(pg, 'extension'); await pg.waitForSelector('[data-parametres] [data-auto-actives]', { timeout: 20000 }).catch(() => {}); p = await lireP(); }
        // (29 déc., vague 2) depuis reglages-vinted, la rangée « Automatisations » vit dans Réglages Vinted (`site-vinted`, banc
        // reglages-sites-ouvrent) : la catégorie se demande comme « ⋯ › Réglages Vinted » (`vrm:parametres-categorie`).
        if (p == null) { await pg.evaluate(() => { window.__vrmCategorieDemandee = 'site-vinted'; window.dispatchEvent(new Event('vrm:parametres-categorie')); }).catch(() => {}); await pg.waitForSelector('[data-parametres] [data-auto-actives]', { timeout: 20000 }).catch(() => {}); p = await lireP(); }
        if (p == null) await shot(pg, `${vp.width}-${theme}-A-parametres`);
        if (doigt) { await pg.goto(URL0('tab=menu'), { waitUntil: 'domcontentloaded' }); await attendreEcran(pg, '^menu$'); }
        await pg.waitForSelector('[data-n-plus-entree="automatisations-ext"][data-auto-actives]', { timeout: 30000 }).catch(() => {});
        const m = await pg.evaluate(() => { const a = document.querySelector('[data-n-plus-entree="automatisations-ext"][data-auto-actives]'); return a ? a.getAttribute('data-auto-actives') : null; }).catch(() => null);
        if (m == null) await shot(pg, `${vp.width}-${theme}-A-menu`);
        dit(p === ATTENDU, `A ${T} · Paramètres → Automatisations dit ${ATTENDU} (fait à la main)`, `data-auto-actives=${p}`);
        dit(m === p && m != null, `A ${T} · le Menu dit le MÊME nombre que Paramètres`, `menu=${m} paramètres=${p}`);
      });

      // ── S · État des actions : son geste mène à l'écran qui installe l'extension ─────────────────────────
      if (fait('S') && !doigt) await essaie(`S ${T}`, async () => {
        await assure(); await pg.goto(URL0('tab=communaute'), { waitUntil: 'domcontentloaded' }); await attendreEcran(pg, '^communaute$');
        await pg.waitForSelector('[data-n-plus-entree="etat-actions"]:visible', { timeout: 20000 });
        await pg.locator('[data-n-plus-entree="etat-actions"]:visible').first().click({ timeout: 5000 });
        const g = pg.locator('[data-etat-geste="maj"]:visible').first();
        await g.waitFor({ timeout: 10000 }).catch(() => {});
        if (!(await g.count())) { const code = await pg.evaluate(() => { const b = document.querySelector('[data-etat-code]'); return b && b.getAttribute('data-etat-code'); }).catch(() => null); dit(false, `S ${T} · le panneau montre « Installer l'extension »`, `code=${code}`); return; }
        await g.click({ timeout: 5000 });
        const d = await attendreEcran(pg, '^(?!communaute$)');
        dit(d === 'extension', `S ${T} · « Installer l'extension » mène à Brancher VRM`, `data-ecran=${d}`);
        await shot(pg, `${vp.width}-${theme}-etat-actions-installer`);
      });

      // ── M · le menu ────────────────────────────────────────────────────────────────
      if (fait('M')) await essaie(`M ${T}`, async () => {
        const ouvrirMenu = async () => {
          await assure();
          if (doigt) { await pg.goto(URL0('tab=menu'), { waitUntil: 'domcontentloaded' }); await attendreEcran(pg, '^menu$'); await pg.waitForSelector('[data-n-plus-entree="ia"]:visible', { timeout: 30000 }).catch(() => {}); await pause(500); }
          else { await pg.goto(URL0('tab=communaute'), { waitUntil: 'domcontentloaded' }); await attendreEcran(pg, '.'); await pg.waitForSelector('[data-n-plus-entree="ia"]:visible', { timeout: 20000 }).catch(() => {}); await pause(500); }
        };
        await ouvrirMenu();
        if (!doigt) { await pg.click('[data-nav-compte]', { timeout: 8000 }).catch(() => {}); await pg.waitForSelector('#vrm-menu-compte', { timeout: 5000 }).catch(() => {}); await pause(300); }
        await shot(pg, `${vp.width}-${theme}-menu`);
        const cles = await pg.evaluate((doigt) => {
          const racine = document;
          const out = [];
          for (const el of racine.querySelectorAll('[data-n-plus-entree],[data-nav-entree],[data-question-ouvrir],[data-fgs-menu],[data-scc-menu]')) {
            if (!el.getClientRects().length) continue;
            const k = el.getAttribute('data-n-plus-entree') || el.getAttribute('data-nav-entree') || (el.hasAttribute('data-question-ouvrir') ? 'question' : '');
            if (k && !out.includes(k)) out.push(k);
          }
          return out;
        }, doigt);
        const zone = cles.filter((k) => ENTREES_MENU[k]);
        dit(zone.length >= 5, `M ${T} · le menu porte les entrées de la zone`, cles.join(','));
        for (const k of zone) {
          await ouvrirMenu();
          const dansMenu = !doigt && !(await pg.locator(`[data-n-plus-entree="${k}"]:visible, [data-nav-entree="${k}"]:visible`).count());
          if (dansMenu) { await pg.click('[data-nav-compte]', { timeout: 8000 }).catch(() => {}); await pg.waitForSelector('#vrm-menu-compte', { timeout: 5000 }).catch(() => {}); await pause(300); }
          const sel = k === 'question' ? '[data-question-ouvrir]:visible' : `[data-n-plus-entree="${k}"]:visible, [data-nav-entree="${k}"]:visible`;
          const loc = pg.locator(sel).first();
          const av = await empreinte(pg); const nf = fenetres.length;
          await toucher(loc).catch(() => {});
          await pause(1100);
          const ap = await empreinte(pg);
          const att = ENTREES_MENU[k];
          // Le téléphone ne reçoit pas d'extension : « Automatisations » y ouvre l'écran Automatismes de VRM (il ne faisait RIEN).
          if (k === 'automatisations-ext' && doigt) dit(ap.ecran === 'automatisations', `M ${T} · « automatisations-ext » ouvre l'écran Automatismes (téléphone, sans extension)`, `data-ecran=${ap.ecran}`);
          else if (att.ecran) dit(new RegExp(att.ecran).test(ap.ecran || '') && !ap.espace, `M ${T} · « ${k} » mène à SON écran`, `data-ecran=${ap.ecran} espace=${ap.espace || '—'}`);
          else dit(ap.feuilles > av.feuilles || ap.toasts > av.toasts || fenetres.length > nf || !pareil(av, ap), `M ${T} · « ${k} » ouvre sa feuille (ou dit pourquoi)`, `avant=${JSON.stringify(av)} après=${JSON.stringify(ap)}`);
        }
      });

      // ── C · Paramètres : chaque catégorie, chaque rangée à chevron ─────────────────────────
      if (fait('C')) await essaie(`C ${T}`, async () => {
        await assure(); await ouvrirParametres(pg);
        await shot(pg, `${vp.width}-${theme}-parametres`);
        const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]);
        dit(cats.length >= 6, `C ${T} · Paramètres montre ses catégories`, cats.join(','));
        const testees = new Set();   // à l'ordinateur, le volet de droite montre plusieurs catégories : une rangée se touche une fois
        for (const c of cats) await essaie(`C ${T} ${c}`, async () => {
          await assure(); await ouvrirParametres(pg, c);
          const e = await empreinte(pg);
          dit(e.cat === c, `C ${T} · la catégorie « ${c} » s'ouvre`, `ouverte=${e.cat}`);
          const morts = await chevronsMorts(pg);
          dit(!morts.length, `Z ${T} · catégorie ${c} : aucun chevron mort`, morts.join(' ; '));
          const rangees = (await rangeesAChevron(pg)).filter((r) => !NE_PAS_TOUCHER.test(r.sel) && !testees.has(r.sel)); rangees.forEach((r) => testees.add(r.sel));
          let base = await empreinte(pg);
          for (const r of rangees) await essaie(`C ${T} ${c} › ${r.id}`, async () => {
            // Revenir à la catégorie sans recharger quand c'est possible (retour, Échap) ; sinon, recharger.
            if (S.tombee || pg.isClosed() || !pareil(await empreinte(pg).catch(() => null), base)) {
              await pg.keyboard.press('Escape').catch(() => {}); await pause(300);
              for (const ret of ['[data-sous-retour]:visible', '[data-v3-retour]:visible']) { if (!pareil(await empreinte(pg).catch(() => null), base) && (await pg.locator(ret).count().catch(() => 0))) { await pg.locator(ret).first().click({ timeout: 3000 }).catch(() => {}); await pause(400); } }
              if (S.tombee || pg.isClosed() || !pareil(await empreinte(pg).catch(() => null), base)) { await assure(); await ouvrirParametres(pg, c); base = await empreinte(pg); }
            }
            const loc = pg.locator(`[data-parametres] ${r.sel}`).first();
            if (!(await loc.count())) { dit(false, `C ${T} · ${c} › ${r.id} retrouvée`, r.sel); return; }
            const av = await empreinte(pg); const nf = fenetres.length;
            await toucher(loc).catch(() => {});
            await pause(900);
            const ap = await empreinte(pg);
            const bouge = !pareil(av, ap) || fenetres.length > nf;
            dit(bouge, `C ${T} · ${c} › ${r.id} ouvre quelque chose`, bouge ? '' : `rien n'a changé : ${JSON.stringify(ap)}`);
            if (!bouge) await shot(pg, `${vp.width}-${theme}-KO-${c}-${String(r.id).replace(/[^a-z0-9-]/gi, '_').slice(0, 40)}`);
            const site = /^reglages-(vinted|ebay|leboncoin|vestiaire)$/.exec(String(r.id)) || /data-reglages-site-lien="([a-z]+)"/.exec(r.sel);
            if (site) dit(ap.cat === 'site-' + site[1], `C ${T} · ${c} › Réglages ${site[1]} ouvre les réglages de CE site`, `ouverte=${ap.cat}`);
            if (ap.espace && !(site && ap.espace === site[1])) dit(false, `C ${T} · ${c} › ${r.id} n'atterrit dans l'espace d'aucun autre site`, `espace=${ap.espace}`);
          });
        });
      });

      // ── T · les interrupteurs de Paramètres gardent leur état ──────────────────────────
      if (fait('T')) await essaie(`T ${T}`, async () => {
        await assure(); await ouvrirParametres(pg);
        const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]);
        let n = 0;
        for (const c of cats) {
          await assure(); await ouvrirParametres(pg, c);
          const sw = await pg.evaluate(() => [...document.querySelectorAll('[data-parametres] [role="switch"]')].filter((e) => e.getClientRects().length && !e.disabled && e.getAttribute('aria-disabled') !== 'true')
            .map((e) => { const h = e.closest('[data-reglage-id]'); const a = [...e.attributes].find((x) => x.name.startsWith('data-') && x.name !== 'data-n-switch'); return h ? `[data-reglage-id="${h.getAttribute('data-reglage-id')}"] [role="switch"]` : a ? `[${a.name}${a.value ? `="${a.value}"` : ''}]` : null; }).filter(Boolean));
          for (const s of [...new Set(sw)]) {
            await assure(); await ouvrirParametres(pg, c);
            const loc = pg.locator(`[data-parametres] ${s}`).first();
            const lit = () => loc.evaluate((e) => (e.getAttribute('data-n-switch') || String(e.getAttribute('aria-checked') != null ? e.getAttribute('aria-checked') : e.checked))).catch(() => null);
            const avant = await lit(); if (avant == null || avant === 'pas-su' || avant === 'mixed') continue;
            const nfe = await pg.evaluate(() => [...document.querySelectorAll('[role="dialog"],[aria-modal="true"]')].filter((e) => e.getClientRects().length).length);
            await toucher(loc).catch(() => {});
            await pause(700);
            const conf = await pg.evaluate(() => [...document.querySelectorAll('[role="dialog"],[aria-modal="true"]')].filter((e) => e.getClientRects().length).length);
            if (conf > nfe) continue;   // une confirmation (un geste qui coûte) : hors de ce contrôle
            const apres = await lit();
            if (apres === avant) { dit(false, `T ${T} · ${c} › ${s} change d'état au toucher`, `${avant} → ${apres}`); continue; }
            await pause(1800);   // l'écriture différée part
            await assure(); await ouvrirParametres(pg, c);
            const relu = await lit();
            dit(relu === apres, `T ${T} · ${c} › ${s} garde son état au rechargement`, `${avant} → ${apres} → relu ${relu}`);
            n++;
            // remis comme avant (les suivants partent du même point)
            if (relu === apres) { await toucher(pg.locator(`[data-parametres] ${s}`).first()).catch(() => {}); await pause(1500); }
          }
        }
        dit(n >= 1, `T ${T} · au moins un interrupteur essayé`, String(n));
      });
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('KO  ' + (e && e.stack)); process.exit(1); });
