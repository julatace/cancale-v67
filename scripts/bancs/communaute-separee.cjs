require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « COMMUNAUTÉ : DEUX PORTÉES, JAMAIS MÊLÉES » (19 déc.)
//  BANC_PORT=7994 CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/bancs/communaute-separee.cjs
//  (DIST=dossier construit, par défaut dist ; CAPTURES=dossier ; BANC_MUTATION=groupe-tous)
//
//  Julien (19 déc., iPhone, sombre) : « Je suis dans le groupe… la carte des revendeurs :
//  il y a le groupe et en dessous les statistiques sur les revendeurs de l'application.
//  C'est pas du tout séparé. » Puis : « Créer un groupe » à gauche (la carte) ET à droite
//  (l'onglet Groupes) — « c'est ce genre de choses qui sont débiles ».
//  Juge, à 390 tactile SOMBRE et 1512 sombre, avec des données INVENTÉES
//  (5 revendeurs sur la carte, un groupe à code de 2 membres, un groupe « pro ») :
//   · « Revendeurs » (carte, classement) : le titre « Revendeurs VRM », les chiffres de
//     TOUTE l'app (5), jamais un groupe (ni choix de groupe, ni nom de groupe, ni
//     « Créer un groupe », ni « Rejoindre ») ; le classement est demandé SANS groupe ;
//   · « Mes groupes » : aucune carte, aucun chiffre de l'app ; « Créer un groupe » et
//     « Rejoindre » UNE fois ; les groupes à code rangés en liste ;
//   · la page d'un groupe (« Ce groupe ») : SES membres seulement (2, jamais les 3
//     autres revendeurs), ses chiffres, son classement demandé AVEC son id ; ni carte,
//     ni chiffre de l'app, ni création ;
//   · dans CHAQUE vue : chaque action une seule fois (hors rangées d'une liste), au plus
//     un bouton plein, des cibles de 44 px, rien qui déborde ;
//   · sur TOUTE la Communauté : une seule entrée « Créer un groupe ».
//  Mutation `groupe-tous` : la page d'un groupe montre tous les profils (la règle
//  « ses membres seulement » réaffaiblie dans le code servi) ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require(path.join(RACINE, 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || 7994);
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const MUTATION = process.env.BANC_MUTATION || '';
const CAPTURES = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n').slice(0, 3).join(' / ').slice(0, 400)); } };

// ── Les personnes et les groupes (inventés) ──────────────────────────────────
const MOI = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const JETON = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: MOI, email: 'banc@exemple.test', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: MOI, email: 'banc@exemple.test' } };
const P = (pid, pseudo, ville, lat, lon, moi = false) => ({ pid, pseudo, ville, pays: 'FR', lat, lon, moi, premier: false, depuis: '2026-11-01T00:00:00Z' });
const PROFILS = [
  P('p-alice', 'alice_banc', 'Cancale', 48.7, -1.85, true),
  P('p-bruno', 'bruno_banc', 'Cancale', 48.7, -1.85),
  P('p-carla', 'carla_horsgroupe', 'Rennes', 48.1, -1.7),
  P('p-dan', 'dan_horsgroupe', 'Lyon', 45.75, 4.85),
  P('p-eve', 'eve_horsgroupe', 'Paris', 48.85, 2.35),
];
const HORS = ['carla_horsgroupe', 'dan_horsgroupe', 'eve_horsgroupe'];
const G020 = { id: 'g-voisins', nom: 'Les voisins', code: 'MNPQRS23', createur: true, membres: ['p-alice', 'p-bruno'] };
const GPRO = { id: 'g-atelier', nom: 'Atelier banc', description: '', visibilite: 'invitation', role: 'proprietaire', membres: 3, attente: 1, coachs: 0, partagent: 1, plafond: 5000, regles: 'Respect.', code: 'ABCDEFGH' };
const appels = [];
let PANNE = false;   // la lecture de la carte échoue (« pas su »)
function repondre(corps) {
  const a = corps && corps.action;
  appels.push(corps || { action: '(lecture)' });
  if (!a && PANNE) return { ok: false, erreur: 'pas-su', message: 'Pas su.' };
  if (!a) return { ok: true, carte: { moi: { ...PROFILS[0], discord: null }, profils: PROFILS, groupes: [G020] }, discordConnexion: false };
  if (a === 'discord-compte') return { ok: true, discord: '' };
  if (a === 'dd-lire') return { ok: true, demandes: { acces: true, plafond: 10, envoyees24h: 0, recues: [], envoyees: [], contacts: [], bloques: [], deja: [] } };
  if (a === 'classement') {
    const dans = corps.groupe ? PROFILS.filter((p) => G020.membres.includes(p.pid)) : PROFILS;
    const lignes = dans.map((p, i) => ({ pid: p.pid, pseudo: p.pseudo, ville: p.ville, pays: 'FR', ventes: 10 - i, rang: i + 1, moi: p.moi }));
    return { ok: true, classement: { acces: true, periode: corps.periode, n: lignes.length, inscrit: true, visible: true, moi: { rang: 1, ventes: 10 }, lignes } };
  }
  if (a === 'groupe-attente') return { ok: true, demandes: [] };
  if (a === 'groupe-mes-demandes') return { ok: true, demandes: [] };
  if (a === 'pro-lire') return { ok: true, pro: { equipe: [GPRO], rejoints: [], niveau: 0, analyses: false, publie: null } };
  if (a === 'accomp-coucou-lire') return { ok: false, erreur: 'non-installe' };
  if (a === 'pro-membres') return { ok: true, lignes: [{ id: 'm1', nom: 'membre_pro_banc', statut: 'accepte', role: 'membre', partage: 'chiffres', demande_le: '2026-12-01T00:00:00Z', actif_le: '2026-12-18T00:00:00Z' }], total: 1, page: 0, taille: 50, compte: { accepte: 3, attente: 1, coachs: 0, partagent: 1 } };
  return { ok: false, erreur: 'non-installe', message: 'Bientôt.' };
}

// La mutation : la règle « les membres de CE groupe, et eux seuls » réaffaiblie dans le code servi.
// (Le minifieur écrit `.filter((e=>t.membres.includes(e.pid)))` : les parenthèses autour de la flèche sont facultatives.)
const muter = (txt) => (MUTATION === 'groupe-tous' ? txt.replace(/\.filter\(\(?(\w+)=>(\w+)\.membres\.includes\(\1\.pid\)\)?\)/g, '.filter(($1=>!0))') : txt);
if (MUTATION === 'groupe-tous') {
  // Une mutation qui ne touche rien n'est pas une preuve : elle doit trouver la règle dans le code servi.
  const n = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => f.endsWith('.js')).reduce((s2, f) => { const t = fs.readFileSync(path.join(DIST, 'assets', f), 'utf8'); return s2 + (muter(t) !== t ? 1 : 0); }, 0);
  if (!n) { console.log('❌ mutation « groupe-tous » : la règle « ses membres seulement » est introuvable dans le code servi'); process.exit(1); }
}
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  if (path.extname(p) === '.js' && MUTATION) return r.end(muter(fs.readFileSync(p, 'utf8')));
  r.end(fs.readFileSync(p));
});

function fauxSupabase(u, h) {
  const tok = String(h.authorization || '').replace(/^Bearer\s+/i, '');
  const moi = tok === JETON;
  const json = (b, status = 200, hh = {}) => ({ status, body: JSON.stringify(b), headers: { 'content-type': 'application/json', ...hh } });
  const chemin = decodeURIComponent(u).split('?')[0];
  if (/\/auth\/v1\/user/.test(chemin)) return moi ? json({ id: MOI, email: 'banc@exemple.test', email_confirmed_at: '2026-10-01T00:00:00Z', identities: [] }) : json({ msg: 'invalid' }, 401);
  if (/\/auth\/v1\//.test(chemin)) return json(moi ? { access_token: tok, refresh_token: 'r', expires_in: 3600, user: { id: MOI, email: 'banc@exemple.test' } } : {});
  if (/\/rest\/v1\/rpc\/vrm_acces$/.test(chemin)) return json({ obligatoire: false, proprietaire: false, acces: true });
  if (/\/rest\/v1\/rpc\/vrm_acces_pour$/.test(chemin)) return json(true);
  if (/\/rest\/v1\/rpc\//.test(chemin)) return json({ code: 'PGRST202', message: 'absent' }, 404);
  if (/\/rest\/v1\/vinted_accounts/.test(chemin)) return json([{ vinted_user_id: '1', login: 'banc', owner: MOI }]);
  return json([], 200, { 'content-range': '0-0/0' });
}

async function ouvrir(nav, largeur) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  pg.on('dialog', (d) => d.accept()); await pg.addInitScript(() => setInterval(() => { const b = document.querySelector('[data-confirmation] [data-confirmer-ok]'); if (b) b.click(); }, 300));   // (31 déc.) la feuille de VRM remplace la boîte du navigateur
  await pg.addInitScript((s) => {
    try { const at = '2026-11-01T10:00:00.000Z';
      localStorage.setItem('vinted_dark', 'true'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vrm_session', JSON.stringify(s));
      localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
      localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at, statut: null, version: 1 }));
      localStorage.setItem('vrm_parcours_nouveau', JSON.stringify({ etape: 'fin', fini: true, at }));
      localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at, vu: at }));
      localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); } catch (_) {}
  }, SESSION);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const rq = r.request(), u = rq.url();
    if (/supabase\.co\//.test(u)) { const x = fauxSupabase(u, rq.headers()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); }
    return r.abort();
  });
  await pg.route('**/api/**', async (r) => {
    const rq = r.request(), u = new URL(rq.url());
    if (u.pathname === '/api/compte' && u.searchParams.get('mode') === 'communaute') {
      let corps = null; try { corps = rq.postData() ? JSON.parse(rq.postData()) : null; } catch (_) {}
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repondre(corps)) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=communaute`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-communaute-etat]'); return e && e.getAttribute('data-communaute-etat') !== 'charge'; }, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(600);
  return { ctx, pg, erreurs };
}

// ── Ce que voit une vue ──────────────────────────────────────────────────────
const SEL_CREER = '[data-gp-creer], [data-cm-groupe-creer], [data-cm-accomp-creer]';
const SEL_REJOINDRE = '[data-gp-rejoindre], [data-cm-groupe-entrer], [data-cm-accomp-rejoindre]';
const etatVue = (pg) => pg.evaluate(([C, R]) => {
  const zone = document.querySelector('section.vrm-communaute[data-communaute-etat]:not(.vrm-cm-portail)');
  if (!zone) return null;
  const vis = (e) => !!(e.offsetParent || e.getClientRects().length);
  const boutons = [...zone.querySelectorAll('button, a[href]')].filter(vis);
  const nom = (b) => (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim();
  // Les gestes uniques de la vue : hors rangées d'une liste (une rangée par personne répète légitimement son geste),
  // hors contrôles de la carte (MapLibre).
  const uniques = boutons.filter((b) => !b.closest('li, .maplibregl-ctrl, .vrm-cm-ctrl')).map(nom).filter(Boolean);
  const doublons = [...new Set(uniques.filter((t, i) => uniques.indexOf(t) !== i))];
  const pleins = boutons.filter((b) => b.matches('.vrm-cm-primaire, .gp-btn-1, .sb-btn-plein')).length;
  const petits = boutons.filter((b) => !b.closest('.maplibregl-ctrl, .maplibregl-marker')).map((b) => { const r = b.getBoundingClientRect(); return { t: nom(b).slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44);
  return {
    portee: zone.getAttribute('data-cm-portee'), vue: zone.getAttribute('data-cm-vue-active'),
    titre: (zone.querySelector('[data-cm-titre]') || {}).textContent || '',
    // Les grands titres VISIBLES de la zone (le titre de l'app « Communauté » est hors zone) : aucun ne doit s'ajouter.
    grandsTitres: [...zone.querySelectorAll('h1, h2')].filter((h) => vis(h) && h.getBoundingClientRect().height > 2 && parseFloat(getComputedStyle(h).fontSize) >= 20 && !h.closest('.gp-page-tete, [data-cm-classement], [data-pm], .vrm-cm-palmares-tete')).map((h) => h.textContent.trim()),
    surtitreGroupe: [...zone.querySelectorAll('[data-cm-portee-titre="groupe"]')].filter(vis).map((e) => e.textContent.trim()),
    texte: zone.innerText,
    carte: !!zone.querySelector('[data-cm-carte], [data-cm-liste-secours]'),
    chiffresApp: zone.querySelectorAll('[data-cm-chiffres-portee="revendeurs"], [data-cm-chiffre]').length,
    totalApp: (zone.querySelector('[data-cm-chiffre="total"] b') || {}).textContent || null,
    choixGroupe: zone.querySelectorAll('[data-cm-groupe-choix], [data-cm-groupes]').length,
    choixPortee: [...zone.querySelectorAll('[data-cm-portee-choix]')].filter(vis).length,
    creer: [...zone.querySelectorAll(C)].filter(vis).length, rejoindre: [...zone.querySelectorAll(R)].filter(vis).length,
    doublons, pleins, petits, deborde: document.documentElement.scrollWidth - window.innerWidth,
  };
}, [SEL_CREER, SEL_REJOINDRE]);
const capture = async (pg, nom) => { if (!CAPTURES) return; fs.mkdirSync(CAPTURES, { recursive: true }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const cliquer = async (pg, sel) => { await pg.waitForSelector(sel, { timeout: 8000 }); await pg.click(sel); await pg.waitForTimeout(700); };
// Les cibles de 44 px se jugent au DOIGT (390 tactile) ; à la souris (1512), la règle de l'app permet 36 px.
const communs = (e, etq, tactile) => {
  dit(e.grandsTitres.length === 0, `${etq} : un seul grand titre (celui de l'écran), aucun empilé dessous`, e.grandsTitres.join(' | '));
  dit(e.doublons.length === 0, `${etq} : chaque action une seule fois`, e.doublons.join(' | '));
  dit(e.pleins <= 1, `${etq} : au plus un bouton plein (${e.pleins})`);
  const petits = e.petits.filter((x) => (tactile ? x.h < 44 || x.w < 44 : x.h < 36 || x.w < 36));
  dit(petits.length === 0, `${etq} : cibles de ${tactile ? 44 : 36} px`, JSON.stringify(petits.slice(0, 6)));
  dit(e.deborde <= 1, `${etq} : rien ne déborde (${e.deborde} px)`);
};

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de build dans ' + DIST); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if (MUTATION) console.log(`(mutation « ${MUTATION} »)`);
  let creerTotal = 0;
  for (const largeur of [390, 1512]) {
    const etq = String(largeur);
    console.log(`\n── ${largeur} sombre`);
    const { ctx, pg, erreurs } = await ouvrir(nav, largeur);
    creerTotal = 0;
    await essaie(etq + ' revendeurs · carte', async () => {
      const e = await etatVue(pg);
      dit(!!e, `${etq} : la Communauté est lue`);
      if (!e) return;
      await capture(pg, `separee-${etq}-1-revendeurs-carte`);
      dit(e.portee === 'revendeurs' && /Revendeurs VRM/.test(e.titre), `${etq} carte : portée « Revendeurs », titre « Revendeurs VRM »`, `${e.portee} · ${e.titre}`);
      dit(e.totalApp === '5', `${etq} carte : les chiffres de TOUTE l'app (5 revendeurs)`, e.totalApp);
      dit(e.choixGroupe === 0 && !e.texte.includes(G020.nom) && !e.texte.includes(GPRO.nom), `${etq} carte : aucun groupe sous la carte (ni choix, ni nom)`, `choix=${e.choixGroupe}`);
      dit(e.creer === 0 && e.rejoindre === 0, `${etq} carte : ni « Créer un groupe » ni « Rejoindre »`, `creer=${e.creer} rejoindre=${e.rejoindre}`);
      communs(e, etq + ' carte', largeur < 600); creerTotal += e.creer;
    });
    await essaie(etq + ' revendeurs · classement', async () => {
      const avant = appels.length;
      await cliquer(pg, '[data-cm-vue="classement"]');
      await pg.waitForSelector('[data-cm-classement="lu"]', { timeout: 8000 }).catch(() => {});
      const e = await etatVue(pg);
      await capture(pg, `separee-${etq}-2-revendeurs-classement`);
      const cl = appels.slice(avant).filter((x) => x.action === 'classement');
      dit(e.portee === 'revendeurs' && /Revendeurs VRM/.test(e.titre), `${etq} classement : sous « Revendeurs VRM »`, `${e.portee} · ${e.titre}`);
      dit(cl.length > 0 && cl.every((x) => !x.groupe), `${etq} classement : demandé SANS groupe (toute l'app)`, JSON.stringify(cl));
      dit(e.choixGroupe === 0 && !e.texte.includes(G020.nom) && e.creer === 0 && e.rejoindre === 0, `${etq} classement : aucun groupe, aucune création`, `choix=${e.choixGroupe} creer=${e.creer}`);
      communs(e, etq + ' classement', largeur < 600); creerTotal += e.creer;
    });
    await essaie(etq + ' mes groupes', async () => {
      await cliquer(pg, '[data-cm-portee-choix="groupes"]');
      await pg.waitForSelector('[data-gp="lu"]', { timeout: 8000 });
      await pg.waitForTimeout(400);
      const e = await etatVue(pg);
      await capture(pg, `separee-${etq}-3-mes-groupes`);
      dit(e.portee === 'groupes' && /Mes groupes/.test(e.titre), `${etq} mes groupes : titre « Mes groupes »`, `${e.portee} · ${e.titre}`);
      dit(!e.carte && e.chiffresApp === 0, `${etq} mes groupes : ni carte ni chiffre de l'app`, `carte=${e.carte} chiffres=${e.chiffresApp}`);
      dit(e.creer === 1 && e.rejoindre === 1, `${etq} mes groupes : « Créer un groupe » et « Rejoindre » UNE fois`, `creer=${e.creer} rejoindre=${e.rejoindre}`);
      dit(e.texte.includes(G020.nom) && e.texte.includes(GPRO.nom), `${etq} mes groupes : le groupe à code et le groupe pro sont rangés ici`);
      communs(e, etq + ' mes groupes', largeur < 600); creerTotal += e.creer;
    });
    await essaie(etq + ' ce groupe (à code)', async () => {
      const avant = appels.length;
      await cliquer(pg, `[data-cm-groupe-ouvrir="${G020.id}"]`);
      await pg.waitForSelector('[data-cm-groupe-page]', { timeout: 8000 });
      await pg.waitForSelector('[data-cm-classement="lu"]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const e = await etatVue(pg);
      await capture(pg, `separee-${etq}-4-ce-groupe`);
      const membres = await pg.$$eval('[data-gc-membre]', (l) => l.length);
      const cl = appels.slice(avant).filter((x) => x.action === 'classement');
      dit(e.portee === 'groupe' && e.surtitreGroupe.includes('Ce groupe'), `${etq} ce groupe : la page dit « Ce groupe »`, `${e.portee} · ${e.surtitreGroupe}`);
      dit(membres === 2 && HORS.every((x) => !e.texte.includes(x)), `${etq} ce groupe : SES 2 membres, aucun des 3 autres revendeurs`, `membres=${membres} hors=${HORS.filter((x) => e.texte.includes(x))}`);
      dit(!e.carte && e.chiffresApp === 0 && !e.texte.includes('5 revendeurs'), `${etq} ce groupe : ni carte ni chiffre de l'app dessous`, `carte=${e.carte} chiffres=${e.chiffresApp}`);
      dit(cl.length > 0 && cl.every((x) => x.groupe === G020.id), `${etq} ce groupe : son classement est demandé AVEC son id`, JSON.stringify(cl));
      dit(e.creer === 0 && e.rejoindre === 0, `${etq} ce groupe : aucune création ni « Rejoindre »`);
      dit(e.choixPortee === 0, `${etq} ce groupe : le choix « Revendeurs · Mes groupes » s'efface (le retour suffit)`, e.choixPortee);
      communs(e, etq + ' ce groupe', largeur < 600); creerTotal += e.creer;
      await cliquer(pg, '[data-cm-groupe-retour]');
    });
    await essaie(etq + ' ce groupe (pro)', async () => {
      await cliquer(pg, `[data-gp-groupe="${GPRO.id}"] [data-gp-groupe-ouvrir]`);
      await pg.waitForSelector('[data-gp-page]', { timeout: 8000 });
      await pg.waitForTimeout(500);
      const e = await etatVue(pg);
      await capture(pg, `separee-${etq}-5-groupe-pro`);
      dit(e.surtitreGroupe.includes('Ce groupe'), `${etq} groupe pro : la page dit « Ce groupe »`, e.surtitreGroupe);
      dit(!e.carte && e.chiffresApp === 0 && HORS.every((x) => !e.texte.includes(x)), `${etq} groupe pro : ni carte, ni chiffre, ni revendeur de l'app`, `carte=${e.carte} chiffres=${e.chiffresApp}`);
      dit(e.creer === 0, `${etq} groupe pro : aucune création`);
      dit(e.portee === 'groupe' && e.choixPortee === 0, `${etq} groupe pro : portée « groupe », sans le choix de portée`, `${e.portee} · ${e.choixPortee}`);
      const regles = await pg.$$eval('[data-gp-regles-modifier]', (l) => l.length);
      dit(regles === 0, `${etq} groupe pro : « Modifier les règles » n'existe plus à côté de « ⋯ » (un seul chemin)`);
      communs(e, etq + ' groupe pro', largeur < 600); creerTotal += e.creer;
    });
    dit(creerTotal === 1, `${etq} : une seule entrée « Créer un groupe » sur toute la Communauté (${creerTotal})`);
    dit(erreurs.length === 0, `${etq} : aucune erreur de page`, erreurs.join(' | '));
    await ctx.close();
  }
  // La panne de la carte : dessinée DANS son cadre, sous le choix de portée (« Mes groupes » reste joignable).
  for (const largeur of [390, 1512]) {
    const etq = largeur + ' panne';
    PANNE = true;
    const { ctx, pg } = await ouvrir(nav, largeur);
    await essaie(etq, async () => {
      await pg.waitForSelector('[data-cm-carte-etat="pas-su"]', { timeout: 10000 });
      await capture(pg, `separee-${largeur}-6-panne`);
      const r = await pg.evaluate(() => { const f = document.querySelector('[data-cm-carte-etat="pas-su"]'); const b = f.getBoundingClientRect();
        return { dedans: !!f.querySelector('[data-cm-panne]'), h: Math.round(b.height), choix: document.querySelectorAll('[data-cm-portee-choix]').length }; });
      dit(r.dedans && r.h >= 300, `${etq} : la panne est dessinée dans le cadre de la carte (${r.h} px)`, JSON.stringify(r));
      dit(r.choix === 2, `${etq} : le choix « Revendeurs · Mes groupes » reste là`, r.choix);
      const e = await etatVue(pg);
      dit(e.grandsTitres.length === 0, `${etq} : un seul grand titre`, e.grandsTitres.join(' | '));
    });
    PANNE = false;
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
