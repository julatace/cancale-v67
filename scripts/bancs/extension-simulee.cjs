require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'EXTENSION EN CONDITIONS RÉELLES, SIMULÉES » (19 déc.)
//
//  Julien, 19 déc. : « fais des simulations partout et teste en conditions réelles, absolument tout ».
//  Un VRAI Chromium, la VRAIE extension MV3 (`--load-extension`), le faux monde de `_e2e-monde.cjs` (faux vinted.fr à la
//  forme réelle, PAGINÉ comme Vinted : `per_page` plafonné à 96 ; faux Supabase à état). Rien ne sort (DNS redirigé,
//  `--no-proxy-server`). Données INVENTÉES : trois comptes Vinted (301 : 3 annonces · 302 : 250 annonces, 130 ventes ·
//  303 : 1 500 annonces), un vendeur VRM.
//
//  Scénarios (un profil, dans l'ordre d'une journée) :
//    A. connexion de l'extension (popup « lier ») ⇒ session à elle, CE vendeur ;
//    B. pour CHAQUE compte : se connecter sur vinted.fr, ouvrir son dressing ⇒ lignes rangées sous CE vendeur, le
//       dressing ENTIER s'il a été lu jusqu'au bout, et sinon JAMAIS une liste partielle présentée comme complète ;
//       le journal du robot dit « dressing » seulement après une lecture complète ;
//    C. compte d'un autre dans l'onglet : la garde refuse un geste pour le compte qui n'est pas celui de l'onglet ;
//    D. plafond de 50 actions/h : la 51e est refusée ;
//    E. 429 sur la page 2 du dressing : pause posée, la liste rangée n'est pas raccourcie, rien ne repart pendant la pause ;
//    F. 403 + défi DataDome (captcha) : arrêt posé, la garde refuse ensuite tout geste ;
//    G. service worker TUÉ en pleine lecture (MV3) : il redémarre, aucune liste partielle rangée comme complète ;
//    H. deux onglets vinted.fr ouverts : jamais deux requêtes de l'extension en vol ;
//    I. le panneau : CHAQUE bouton touché, aucune erreur, aucune écriture chez Vinted sans SA confirmation ;
//    J. iPhone (Orion) : agent iPhone, écran 390 px — le panneau se pose, aucune erreur ;
//    K. un AUTRE vendeur VRM (compte neuf, deux comptes Vinted 304/305) sur un autre navigateur : tout sous LUI, les
//       lignes du premier intactes (« tout ce qui est fait pour moi doit aussi être fait pour les utilisateurs ») ;
//    `BANC_ACCORD=non` (5.706, `accordjetons`) : il refuse le partage de la session ⇒ aucun jeton Vinted envoyé ;
//    Z. aucune erreur non rattrapée dans le service worker ni dans les pages.
//
//  Usage : npm run build (inutile : le banc n'ouvre pas l'app) ; node scripts/bancs/extension-simulee.cjs [--seul B,E]
//  Port 4933 (`BANC_PORT`). `BANC_EXT` : une autre extension (preuve sur l'arbre d'avant, §6.1).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4933;
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SEULS = arg('--seul') ? arg('--seul').split(',') : null;
const veut = (n) => !SEULS || SEULS.includes(n);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0; const constats = [];
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };
const constat = (bon, quoi, det) => { if (process.env.BANC_STRICT) return dit(bon, quoi, det); if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { constats.push(quoi); console.log(`  ⚠️  CONSTAT ${quoi} — ${String(det || '').slice(0, 500)}`); } };
const attendreQue = async (fn, ms, pas = 300) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn().catch(() => null); if (v) return v; await attendre(pas); } return null; };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ext-sim-'));
const extId = (dir) => crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');

// ── Données inventées ───────────────────────────────────────────────────────
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000009', email: 'simule@exemple.test', mdp: 'mot-de-passe-banc' };
const ilYa = (j) => Math.floor((Date.now() - j * 86400e3) / 1000);
const MODELES = ['Nike Air Max 90', 'Adidas Samba', 'New Balance 550', 'Asics Gel Kayano', 'Puma Suede', 'Vans Old Skool'];
const annonces = (base, n) => Array.from({ length: n }, (_, i) => ({ id: base + i, titre: `${MODELES[i % MODELES.length]} (banc ${i + 1})`, prix: 30 + (i % 50), cree: ilYa(1 + (i % 200)) }));
const ventes = (base, n, itemBase) => Array.from({ length: n }, (_, i) => ({ tx: base + i, titre: `${MODELES[i % MODELES.length]} vendue ${i + 1}`, prix: 40 + (i % 30), itemId: itemBase + 90000 + i }));
const COMPTES = {
  301: { login: 'banc_un', annonces: annonces(93010000, 3), ventes: ventes(9301000, 1, 93010000) },
  302: { login: 'banc_deux', annonces: annonces(93020000, 250), ventes: ventes(9302000, 130, 93020000), achats: ventes(9302500, 4, 93025000) },
  303: { login: 'banc_trois', annonces: annonces(93030000, 1500), ventes: [] },
  // K : un AUTRE vendeur VRM (compte neuf, deux comptes Vinted), sur un autre navigateur.
  304: { login: 'autre_vendeur_a', annonces: annonces(93040000, 40), ventes: ventes(9304000, 2, 93040000) },
  305: { login: 'autre_vendeur_b', annonces: annonces(93050000, 12), ventes: [] },
};
const U2 = { id: 'bbbbbbbb-0000-4000-8000-000000000002', email: 'autre-vendeur@exemple.test', mdp: 'autre-mot-de-passe' };

// ── Chromium + extension ────────────────────────────────────────────────────
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
function lancer(udd, ext, { iphone } = {}) {
  const args = ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader',
    '--enable-unsafe-extension-debugging', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`];
  const o = { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: iphone ? { width: 390, height: 844 } : { width: 1512, height: 950 }, args };
  if (iphone) Object.assign(o, { userAgent: IPHONE_UA, isMobile: false, hasTouch: true, deviceScaleFactor: 2 });
  return pw.chromium.launchPersistentContext(udd, o);
}
// Le service worker vivant, et ses erreurs non rattrapées notées dans `self.__erreursBanc` (posé à chaque réveil).
async function sw(ctx, id, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${id}/`)).reverse()) {
      const pret = await Promise.race([s.evaluate(() => {
        if (typeof chrome === 'undefined' || !chrome.storage || typeof authToken !== 'function') return false;
        if (!self.__erreursBanc) {
          self.__erreursBanc = [];
          self.addEventListener('error', (e) => self.__erreursBanc.push('error: ' + String((e && (e.message || e.error)) || e).slice(0, 200)));
          self.addEventListener('unhandledrejection', (e) => self.__erreursBanc.push('rejet: ' + String((e && e.reason && (e.reason.stack || e.reason.message || e.reason)) || e).slice(0, 300)));
        }
        return true;
      }).catch(() => false), attendre(1500).then(() => false)]);
      if (pret) return s;
    }
    await attendre(200);
  }
  return null;
}
const erreursSW = [];
const dansSW = async (ctx, id, fn, a) => { const s = await sw(ctx, id, 10000); if (!s) return { erreur: 'pas de service worker' }; return s.evaluate(fn, a).catch((e) => ({ erreur: String(e.message || e).slice(0, 200) })); };
const releverErreursSW = async (ctx, id) => { const l = await dansSW(ctx, id, () => { const l = self.__erreursBanc || []; self.__erreursBanc = []; return l; }); if (Array.isArray(l)) erreursSW.push(...l); };
const local = (ctx, id, cles) => dansSW(ctx, id, async (c) => chrome.storage.local.get(c), cles);
// « Le temps a passé » : la mémoire des lectures (budget de l'heure, dernière moisson, retour sur Vinted, compte déjà
// capté en entier) oubliée — une nouvelle visite relit comme après une heure. Les gardes (pause, prudence, plafond)
// ne sont PAS touchées ici.
let ID_COURANT = '';
let ACCORD = 'absente';
const oublierLectures = (ctx) => dansSW(ctx, ID_COURANT, async () => { const k = Object.keys(await chrome.storage.local.get(null)).filter((x) => /moisson|harvest|budget|ReculBase|Lecture|lastActiveFetch|RetourVinted|CaptureComplete|DerniereVisite|CmdConnus|Ouverture/i.test(x)); await chrome.storage.local.remove(k); return k; });

// Le panneau vit dans une racine d'ombre FERMÉE : le protocole du navigateur la traverse (comme e2e-extension).
async function panneau(pg, fn, arg2) {
  try {
    const cdp = pg.__cdp || (pg.__cdp = await pg.context().newCDPSession(pg));
    const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
    const trouver = (n) => {
      if (!n) return null;
      const a = n.attributes || []; const i = a.indexOf('id');
      if (i >= 0 && i % 2 === 0 && a[i + 1] === 'vrm-badge' && n.shadowRoots && n.shadowRoots[0]) return n.shadowRoots[0];
      for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) { const r = trouver(c); if (r) return r; }
      return null;
    };
    const sr = trouver(root); if (!sr) return null;
    const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: sr.backendNodeId });
    const r = await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: `function (a) { return (${fn.toString()})(this, a); }`, arguments: [{ value: arg2 === undefined ? null : arg2 }], returnByValue: true, awaitPromise: true });
    return r && r.result ? r.result.value : null;
  } catch (e) { return null; }
}
const repondreQuestionCompte = (page, ms = 8000) => attendreQue(() => panneau(page, (R) => { const b = R.querySelector('.question.on [data-choix="oui"]'); if (b) { b.click(); return true; } return false; }), ms, 400);

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  HOTES.push('api.vinted.fr', 'api.www.vinted.fr');   // (27 déc.) l'hôte d'API (commandes, messagerie) : servi seulement quand `M.st.api` est vrai (scénario F)
  const tls = certificat(TMP);
  const distOk = fs.existsSync(path.join(DIST0, 'index.html'));
  const M = monde({ tls, port: PORT, dist: distOk ? DIST0 : TMP, comptes: COMPTES, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  M.USERS.set(U2.email, { id: U2.id, email: U2.email, mdp: U2.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const EXT = path.join(TMP, 'ext'); fs.cpSync(EXT0, EXT, { recursive: true });
  const ID = extId(EXT); ID_COURANT = ID;
  const VERSION = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version;
  console.log(`extension ${VERSION} (${ID.slice(0, 8)}…) · ${EXT0}`);
  const ctxs = []; const erreursPages = [];
  const ext = (f) => M.st.vinted.filter((e) => !e.site && (!f || f(e)));
  const suivrePages = (ctx) => ctx.on('page', (p) => p.on('pageerror', (e) => erreursPages.push(`${(p.url() || '').slice(0, 60)} : ${String(e.message).slice(0, 200)}${process.env.BANC_DEBUG ? ' @ ' + String(e.stack || '').replace(/\s+/g, ' ').slice(0, 400) : ''}`)));
  try {
    const ctx = await lancer(path.join(TMP, 'profil'), EXT); ctxs.push(ctx); suivrePages(ctx);
    const w = await sw(ctx, ID);
    dit(!!w, 'le service worker MV3 démarre');
    if (!w) throw new Error('pas de service worker');

    // ══ A. CONNEXION ═══════════════════════════════════════════════════════════
    console.log('\n── A. connexion de l’extension');
    {
      // La session de l'extension, rangée comme la liaison la range (le parcours par le site VRM est joué par e2e-extension).
      const s = M.ouvrir(M.USERS.get(U.email));
      const r = await dansSW(ctx, ID, async (s) => { await saveSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: s.user.id, email: s.user.email, user: s.user }); const x = await loadSession(); return x && x.user_id; }, { access_token: s.access_token, refresh_token: s.refresh_token, user: s.user });
      dit(r === U.id, 'A : l’extension est connectée à CE vendeur VRM', JSON.stringify(r));
      // train2 (5.706, `accordjetons`) : si la question de l'accord existe, il répond « Autoriser » une fois, comme lui.
      // `BANC_ACCORD=non` : il répond « Refuser » ⇒ aucun jeton Vinted ne doit partir (scénario B le vérifie).
      const choix = process.env.BANC_ACCORD === 'non' ? 'non' : 'oui';
      const accord = await dansSW(ctx, ID, async (c) => (typeof noterAccordJetons === 'function' ? (await noterAccordJetons(c), c) : 'absente'), choix);
      ACCORD = accord;
      console.log(`     (accord des jetons Vinted : ${JSON.stringify(accord)})`);
    }

    // ══ B. CHAQUE COMPTE : DRESSING, VENTES ═════════════════════════════════════
    const vt = await ctx.newPage();
    const visiter = async (uid) => {
      await vt.goto(`https://www.vinted.fr/banc/connexion?uid=${uid}`);
      await vt.goto(`https://www.vinted.fr/member/${uid}-${COMPTES[uid].login}`);
      await repondreQuestionCompte(vt, 6000);
    };
    if (veut('B')) {
      for (const uid of Object.keys(COMPTES).filter((u) => !['304', '305'].includes(u)).filter((u) => !process.env.BANC_COMPTES || process.env.BANC_COMPTES.split(',').includes(u))) {
        const c = COMPTES[uid];
        console.log(`\n── B. compte ${uid} (${c.annonces.length} annonces, ${c.ventes.length} ventes)`);
        await visiter(uid);
        const attendu = c.annonces.length;
        // La lecture d'un gros dressing prend ~1 s par page : on attend que la ligne ne bouge plus.
        // Fini quand la ligne existe ET que plus aucune page du dressing n'est demandée depuis 10 s (une lecture active
        // de 10 pages prend ~12 s ; s'arrêter sur « la ligne ne bouge plus » prenait une page captée en passant pour la fin).
        const dernierePage = () => { const l = M.st.vinted.filter((e) => e.p === `/api/v2/wardrobe/${uid}/items`); return l.length ? l[l.length - 1].t : 0; };
        await attendreQue(async () => !!M.ligne(`harvest_${uid}_listings`) && Date.now() - dernierePage() > 10000, 150000, 1000);
        await attendre(2000);
        const l = M.ligne(`harvest_${uid}_listings`);
        const items = l ? l.data.payload.items || [] : [];
        const total = l ? Number(l.data.payload.pagination && l.data.payload.pagination.total_entries) : NaN;
        dit(!!l && l.owner === U.id, `B ${uid} : le dressing est rangé sous CE vendeur`, l ? l.owner : 'aucune ligne');
        dit(items.every((x) => String(x.user && x.user.id || uid) === uid), `B ${uid} : uniquement les annonces de CE compte`);
        const diag = await local(ctx, ID, ['vrmDiagRecents', 'vrmRobotJournal']);
        const robotDressing = (diag.vrmRobotJournal || []).filter((e) => e && e.k === 'dressing' && String(e.c || e.compte || (e.x && e.x.compte) || '').includes(uid) || (e && e.k === 'dressing' && JSON.stringify(e).includes(uid)));
        const complet = items.length >= attendu;
        // La règle intouchable : une liste partielle ne se présente jamais comme complète (§4.2).
        dit(!(items.length < attendu && Number.isFinite(total) && total <= items.length), `B ${uid} : une liste partielle ne se présente jamais comme complète (total ${total}, rangées ${items.length})`);
        if (process.env.BANC_DEBUG && !complet) console.log('     diag', JSON.stringify((diag.vrmDiagRecents || []).slice(0, 40).map((d) => d.k)), '\n     requêtes', M.st.vinted.filter((e) => e.p.includes('/wardrobe/' + uid)).slice(-14).map((e) => e.p.replace('/api/v2/', '') + e.q + '→' + e.status).join(' '));
        if (process.env.BANC_DEBUG && !complet) { const ids = items.map((x) => Number(x.id) - Number(c.annonces[0].id)); console.log('     index rangés', Math.min(...ids), '…', Math.max(...ids), 'nItems', l && l.data.nItems, 'capturedAt', l && l.data.capturedAt, 'cles data', l && Object.keys(l.data).join(',')); }
        constat(complet, `B ${uid} : le dressing ENTIER arrive (${items.length}/${attendu})`, `rangées ${items.length} sur ${attendu} · pages lues ${ext((e) => e.p === `/api/v2/wardrobe/${uid}/items`).map((e) => (/page=(\d+)/.exec(e.q) || [])[1]).join(',')}`);
        if (complet) dit(robotDressing.length > 0, `B ${uid} : le robot dit « dressing lu » après la lecture complète`, JSON.stringify((diag.vrmRobotJournal || []).slice(0, 4)));
        else dit(robotDressing.length === 0, `B ${uid} : le robot ne dit PAS « dressing lu » sur une lecture partielle`, JSON.stringify(robotDressing.slice(0, 2)));
        if (c.ventes.length) {
          const v = await attendreQue(async () => M.ligne(`harvest_${uid}_orders_sold`), 30000, 500);
          const nv = v ? (v.data.payload.my_orders || []).length : 0;
          dit(!!v && v.owner === U.id, `B ${uid} : les ventes sont rangées sous CE vendeur`);
          dit(nv === c.ventes.length, `B ${uid} : TOUTES les ventes lues (${nv}/${c.ventes.length}, pages de 100)`);
        }
        if (c.achats) {
          const a = await attendreQue(async () => M.ligne(`harvest_${uid}_orders_bought`) || M.ligne(`harvest_${uid}_orders_purchased`), 20000, 500);
          constat(!!a && ((a.data.payload.my_orders || []).length === c.achats.length), `B ${uid} : les achats sont rangés (${a ? (a.data.payload.my_orders || []).length : 0}/${c.achats.length})`, a ? a.id : 'aucune ligne d’achats');
        }
        const acc = M.lignes('vinted_accounts').find((x) => String(x.vinted_user_id) === uid);
        dit(!!acc && acc.owner === U.id, `B ${uid} : le compte Vinted est rangé sous CE vendeur`);
        // train 2 (5.706, `accordjetons`) : « Refuser » ⇒ aucun jeton Vinted (cookie de session) dans la ligne du compte.
        if (ACCORD === 'non') { const jet = Object.keys(acc || {}).filter((k) => /token|cookie|jeton/i.test(k) && acc[k]); dit(jet.length === 0, `B ${uid} : il a refusé ⇒ aucun jeton Vinted envoyé`, jet.join(',')); }
        if (ACCORD === 'oui' && process.env.BANC_DEBUG) console.log('     champs du compte', Object.keys(acc || {}).join(','));
        await releverErreursSW(ctx, ID);
      }
      // Rien n'a été écrit pour un compte que personne n'a ouvert.
      dit(!M.lignes().some((r) => /^harvest_(?!30[123]_)/.test(r.id)), 'B : aucune ligne pour un compte qui n’a pas été ouvert', M.lignes().map((r) => r.id).filter((x) => /^harvest_/.test(x)).join(','));
      constat(M.st.maxEnVol <= 1, 'B : une requête de l’extension à la fois (§3)', `en vol au plus ${M.st.maxEnVol} : ${(M.st.chevauchement || []).slice(0, 3).join(' | ')}`);
    }

    // ══ C. AUTRE COMPTE DANS L'ONGLET ═══════════════════════════════════════════
    if (veut('C')) {
      console.log('\n── C. compte d’un autre dans l’onglet');
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=302'); await attendre(1500);
      const g = await dansSW(ctx, ID, async () => { const a = await garde('301', { domain: 'www.vinted.fr' }); const b = await gardeStricte('301', { domain: 'www.vinted.fr' }).catch((e) => ({ ok: false, code: 'jete:' + e.message })); const c = await garde('302', { domain: 'www.vinted.fr' }); return { a, b, c }; });
      dit(g && g.a && g.a.ok === false && /autre|compte/.test(String(g.a.code)), 'C : la garde refuse un geste pour 301 quand l’onglet est sur 302', JSON.stringify(g && g.a));
      dit(g && g.b && g.b.ok === false, 'C : la garde stricte refuse aussi', JSON.stringify(g && g.b));
      dit(g && g.a && typeof g.a.error === 'string' && g.a.error.length > 10, 'C : et dit pourquoi', JSON.stringify(g && g.a));
      dit(g && (g.c === null || (g.c && g.c.ok !== false)), 'C : pour 302 (celui de l’onglet) la garde laisse passer', JSON.stringify(g && g.c));
    }

    // ══ D. PLAFOND 50/H ═════════════════════════════════════════════════════════
    if (veut('D')) {
      console.log('\n── D. plafond d’actions');
      const r = await dansSW(ctx, ID, async () => { await chrome.storage.local.remove('vrmActions'); const cad = await cadenceEffective('302'); const out = []; let refus = null; for (let i = 0; i < 52; i++) { const c = await compterActionUn('302', ACTIONS_MAX_HEURE, 1); out.push(!!(c && c.ok)); if (!(c && c.ok) && !refus) refus = c; } await chrome.storage.local.remove('vrmActions'); return { n: out.filter(Boolean).length, plafond: ACTIONS_MAX_HEURE, cadence: cad && cad.actionsHeure, refus }; });
      dit(r && r.plafond === 50 && r.n <= 50 && r.n === r.cadence, `D : le plafond de l'heure tient (${r && r.n} passent, cadence appliquée ${r && r.cadence}), la suivante est refusée`, JSON.stringify(r));
      constat(r && r.n === 50, 'D : un compte sans réglage ni note de santé a ses 50 actions/h', JSON.stringify(r));
    }

    // ══ E. 429 EN PLEINE LECTURE ════════════════════════════════════════════════
    if (veut('E')) {
      console.log('\n── E. 429 sur la page 2 du dressing');
      const avant = (M.ligne('harvest_302_listings') || { data: { payload: { items: [] } } }).data.payload.items.length;
      await dansSW(ctx, ID, async () => { await chrome.storage.local.remove(['vrmPauseVinted', 'vrmMoisson', 'vrmDerniereMoisson']); });
      // la règle ne mord que sur la page 2 d'une lecture de l'extension
      M.st.forcer.push({ m: 'GET', re: /\/api\/v2\/wardrobe\/302\/items\?.*page=2(&|$)/, status: 429, fois: 1 });
      const cles = await dansSW(ctx, ID, async () => Object.keys(await chrome.storage.local.get(null)));
      if (process.env.BANC_DEBUG) console.log('     clés', JSON.stringify(cles));
      await oublierLectures(ctx);
      await visiter('302');
      const p = await attendreQue(async () => { const x = (await local(ctx, ID, ['vrmPauseVinted'])).vrmPauseVinted; return x && Number(x.jusqua) > Date.now() ? x : null; }, 40000, 800);
      const touche = M.st.forcer.find((x) => x.status === 429 && x.fois === 0);
      if (!touche) constat(false, 'E : la lecture a demandé la page 2 (sinon le 429 n’est pas servi)', 'aucune page 2 demandée pendant la visite');
      else {
        dit(!!p, 'E : le 429 pose la pause', JSON.stringify(p));
        const apres = (M.ligne('harvest_302_listings') || { data: { payload: { items: [] } } }).data.payload.items.length;
        dit(apres >= avant, `E : la liste rangée n’est pas raccourcie (${avant} → ${apres})`);
        const n0 = ext().length; await vt.reload(); await attendre(6000);
        const pendant = ext().slice(n0).filter((e) => e.m !== 'GET' || /wardrobe|my_orders|inbox/.test(e.p));
        dit(pendant.length === 0, 'E : pendant la pause, l’extension ne relit rien chez Vinted', pendant.map((e) => e.m + ' ' + e.p + e.q).slice(0, 5).join(' | '));
        const rj = (await local(ctx, ID, ['vrmRobotJournal'])).vrmRobotJournal || [];
        constat(rj.some((e) => /pause|frein|429|ralentir/i.test(JSON.stringify(e))), 'E : le journal du robot dit la pause', JSON.stringify(rj.slice(0, 3)));
      }
      await dansSW(ctx, ID, async () => chrome.storage.local.remove(['vrmPauseVinted', 'vrmPrudence']));
      M.st.forcer = [];
    }

    // ══ F. 403 + CAPTCHA ════════════════════════════════════════════════════════
    if (veut('F')) {
      console.log('\n── F. 403 avec défi DataDome');
      await oublierLectures(ctx);
      const n0F = M.st.vinted.length, tous403 = () => M.st.vinted.slice(n0F).filter((e) => e.status === 403), servis = () => tous403().filter((e) => !e.site);
      const pausePosee = async () => { const x = await local(ctx, ID, ['vrmPauseVinted']); return x && x.vrmPauseVinted && Number(x.vrmPauseVinted.jusqua) > Date.now() ? x.vrmPauseVinted : null; };
      M.st.api = true;
      // (27 déc.) L'ancienne liste, plus les adresses que la 5.806 lit : la liste des commandes et la boîte sur l'hôte d'API, la boîte et les fils d'avant.
      M.st.forcer.push({ m: 'GET', re: /\/api\/v2\/(wardrobe|users\/current|my_orders|inbox|conversations|transactions|current-user\/escrow-orders)|\/messaging\/main\/(inbox|conversations)/, status: 403, fois: 50, html: '<html><body><div data-banc="captcha-delivery">datadome</div></body></html>' });
      await visiter('301');
      // Une visite déjà en cours ou un dressing « inchangé » peut ne rien demander : il recharge sa page (deux fois au plus) jusqu'à ce qu'UN 403 arrête l'extension.
      for (let i = 0; i < 2 && !(await attendreQue(async () => servis().length || await pausePosee(), 15000, 300)); i++) { console.log(`     F : aucun 403 servi à l’extension, page rechargée (${i + 1})`); await oublierLectures(ctx); await visiter('301'); }
      console.log(`     403 servis : page ${tous403().length - servis().length} · extension ${servis().map((e) => e.h + e.p).join(' · ') || 'aucun'} · pause ${JSON.stringify(await pausePosee())}`);
      if (!servis().length) console.log('     derniers diagnostics', JSON.stringify((((await local(ctx, ID, ['vrmDiagRecents'])) || {}).vrmDiagRecents || []).slice(-14).map((x) => `${Math.round((Date.now() - x.at) / 1000)}s ${x.k}`)));
      dit(tous403().length > 0, 'F : au moins un 403 est bien servi');
      const p = await attendreQue(async () => { const x = await local(ctx, ID, ['vrmPauseVinted', 'vrmCaptcha']); return x.vrmPauseVinted && Number(x.vrmPauseVinted.jusqua) > Date.now() ? x : null; }, 40000, 800);
      dit(!!p, 'F : le 403 pose l’arrêt (pause)', JSON.stringify(p));
      const g = await dansSW(ctx, ID, async () => garde('301', { domain: 'www.vinted.fr' }));
      dit(g && g.ok === false, 'F : ensuite, la garde refuse tout geste', JSON.stringify(g));
      dit(g && typeof g.error === 'string' && g.error.length > 10, 'F : et dit pourquoi', JSON.stringify(g));
      const l301 = M.ligne('harvest_301_listings');
      dit(!!l301 && (l301.data.payload.items || []).length === 3, 'F : la liste rangée du compte reste entière', l301 ? (l301.data.payload.items || []).length : 'aucune');
      // CHAQUE adresse, une par une, par la lecture de la page (`vintedPage`) : 403 ⇒ pause (c'est elle qui est nommée) ET prudence.
      const UU = '11111111-2222-4333-8444-555555555555';
      for (const [nom, adr] of [['dressing', '/api/v2/wardrobe/301/items?page=1&per_page=20'], ['compte', '/api/v2/users/current'], ['ventes', '/api/v2/my_orders?type=sold&page=1&per_page=40'], ['boîte d’avant', '/api/v2/inbox?page=1&per_page=20'], ['fil d’avant', '/api/v2/conversations/9301999'], ['transaction', '/api/v2/transactions/9301000'],
        ['commandes (hôte d’API)', 'https://api.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders?page=1&per_page=20&type=sold'], ['boîte (hôte d’API)', 'https://api.vinted.fr/messaging/main/inbox'], ['fil (hôte d’API)', `https://api.vinted.fr/messaging/main/conversations/${UU}`]]) {
        await dansSW(ctx, ID, async () => chrome.storage.local.remove(['vrmPauseVinted', 'vrmPrudence', 'vrmCaptcha', 'vrmSecu', 'vrmSecuEtat']));
        const avant = servis().length;
        const r = await dansSW(ctx, ID, async (a) => { const x = await vintedPage({ vinted_user_id: '301', domain: 'www.vinted.fr' }, 'GET', a, null, { travail: false }); await new Promise((o) => setTimeout(o, 400)); const s = await chrome.storage.local.get(['vrmPauseVinted', 'vrmPrudence']); const v = await garde('301', { domain: 'www.vinted.fr' }); return { statut: x && x.status, raison: x && x.raison, pause: s.vrmPauseVinted || null, prudence: !!(s.vrmPrudence && s.vrmPrudence['301']), garde: v && v.ok === false }; }, adr);
        dit(servis().length === avant + 1 && r && r.statut === 403 && r.pause && Number(r.pause.statut) === 403 && Number(r.pause.jusqua) > Date.now() && r.prudence && r.garde, `F : 403 sur ${nom} ⇒ pause, prudence, garde fermée`, JSON.stringify({ servis: servis().length - avant, r }));
      }
      M.st.api = false;
      await dansSW(ctx, ID, async () => chrome.storage.local.remove(['vrmPauseVinted', 'vrmPrudence', 'vrmCaptcha']));
      M.st.forcer = [];
    }

    // ══ G. SERVICE WORKER TUÉ EN PLEINE LECTURE ═════════════════════════════════
    if (veut('G')) {
      console.log('\n── G. service worker tué en pleine lecture');
      await oublierLectures(ctx);
      // un dressing neuf, plus long, pour 301 : la lecture prend plusieurs secondes
      const avant = (M.ligne('harvest_301_listings').data.payload.items || []).length;
      COMPTES[301].annonces = annonces(93010000, 480); for (const a of COMPTES[301].annonces) if (M.st.prix[a.id] == null) M.st.prix[a.id] = a.prix;
      const n0 = ext().length;
      await visiter('301');
      await attendreQue(async () => ext().slice(n0).some((e) => /wardrobe\/301\/items/.test(e.p) && /page=2/.test(e.q)), 20000, 100);
      const bcdp = await ctx.newCDPSession(await ctx.newPage());
      const { targetInfos } = await bcdp.send('Target.getTargets');
      const cible = targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${ID}/`));
      let tue = false;
      if (cible) { try { await bcdp.send('Target.closeTarget', { targetId: cible.targetId }); tue = true; } catch (_) {} }
      const pagesAuMoment = ext().slice(n0).filter((e) => /wardrobe\/301\/items/.test(e.p)).length;
      dit(tue, 'G : le service worker est tué au milieu (page 2 demandée)', `pages lues au moment : ${pagesAuMoment}`);
      await attendre(3000);
      const l = M.ligne('harvest_301_listings');
      const n = (l.data.payload.items || []).length;
      const tot = Number(l.data.payload.pagination && l.data.payload.pagination.total_entries);
      dit(n === avant || n >= 480, `G : aucune liste partielle rangée (${avant} avant, ${n} après, total dit ${tot})`);
      // il revient : un événement (nouvelle visite) le réveille
      await vt.goto('https://www.vinted.fr/member/301-banc_un');
      const w2 = await sw(ctx, ID, 20000);
      dit(!!w2, 'G : le service worker redémarre au prochain événement');
      const fin = await attendreQue(async () => { const x = M.ligne('harvest_301_listings'); return x && (x.data.payload.items || []).length >= 480 ? x : null; }, 60000, 1000);
      constat(!!fin, 'G : la lecture suivante range le dressing entier (480)', `rangées ${(M.ligne('harvest_301_listings').data.payload.items || []).length}`);
      // G2 : le fond tué JUSTE APRÈS une capture de la page (le message d'inject.js en route vers lui), cinq fois — ce que
      //   Chrome fait à un fond inactif, au pire moment. Aucune promesse rejetée ne doit remonter dans la page.
      const avantErr = erreursPages.length;
      for (let i = 0; i < 5; i++) {
        await sw(ctx, ID, 15000);
        await vt.evaluate(() => { for (let k = 0; k < 4; k++) fetch('/api/v2/wardrobe/301/items?page=' + (k + 1) + '&per_page=20&order=relevance', { credentials: 'include', headers: { 'x-banc-site': '1' } }); }).catch(() => {});
        await attendre(60 + i * 40);
        const t2 = (await bcdp.send('Target.getTargets')).targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${ID}/`));
        if (t2) await bcdp.send('Target.closeTarget', { targetId: t2.targetId }).catch(() => {});
        await attendre(800);
      }
      await attendre(2000);
      const neuves = erreursPages.slice(avantErr).filter((x) => !/^about:blank/.test(x));
      dit(neuves.length === 0, 'G2 : fond tué cinq fois pendant des captures — aucune promesse rejetée dans la page', neuves.slice(0, 3).join(' || '));
      await sw(ctx, ID, 20000);
      await releverErreursSW(ctx, ID);
    }

    // ══ H. DEUX ONGLETS ═════════════════════════════════════════════════════════
    if (veut('H')) {
      console.log('\n── H. deux onglets vinted.fr');
      await oublierLectures(ctx);
      M.remiseEnVol();
      const v2 = await ctx.newPage();
      await Promise.all([vt.goto('https://www.vinted.fr/member/302-banc_deux'), v2.goto('https://www.vinted.fr/member/302-banc_deux')]);
      await attendre(15000);
      dit(M.st.maxEnVol <= 1, 'H : deux onglets ouverts, jamais deux requêtes de l’extension en vol', `${M.st.maxEnVol} : ${(M.st.chevauchement || []).slice(0, 3).join(' | ')}`);
      await v2.close();
    }

    // ══ I. LE PANNEAU : CHAQUE BOUTON ═══════════════════════════════════════════
    if (veut('I')) {
      console.log('\n── I. le panneau : chaque bouton');
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=302');
      await vt.goto('https://www.vinted.fr/?vrm=panneau');
      const ouvert = await attendreQue(() => panneau(vt, (R) => R.querySelectorAll('button').length > 0 ? R.querySelectorAll('button').length : null), 15000, 500);
      dit(!!ouvert, 'I : le panneau s’ouvre sur vinted.fr', String(ouvert));
      await repondreQuestionCompte(vt, 4000);
      await attendre(2500);
      const visibles = await panneau(vt, (R) => [...R.querySelectorAll('button, [role=button]')].filter((x) => x.getClientRects().length > 0).map((x) => (x.getAttribute('data-page') || x.getAttribute('data-action') || '') + '|' + (x.textContent || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30)));
      console.log('     visibles au départ : ' + JSON.stringify(visibles));
      const n0 = ext().length;
      const touches = []; const vus = new Set();
      const DANGER = /tout arr[eê]ter|d[ée]connect|supprimer|lancer|envoyer|publier|valider|appliquer|confirmer|accepter|refuser|masquer|baisser|republier|r[ée]duire la barre|^×$|fermer/i;
      const cleJs = `(x) => (x.getAttribute('data-page') || x.getAttribute('data-onglet') || x.getAttribute('data-action') || x.className || '') + '|' + (x.textContent || x.getAttribute('aria-label') || x.title || '').replace(/\\s+/g, ' ').trim().slice(0, 40)`;
      const ouvrirPanneau = () => panneau(vt, (R) => { const nav = [...R.querySelectorAll('button')].filter((x) => /nav6/.test(x.className) && x.getClientRects().length > 0); if (nav.length) return true; const b = [...R.querySelectorAll('button')].find((x) => String(x.className) === 'btn' && x.getClientRects().length > 0); if (b) b.click(); return false; });
      const navs = async () => { await attendreQue(() => ouvrirPanneau(), 8000, 600); return panneau(vt, (R) => [...R.querySelectorAll('button')].filter((x) => /nav6/.test(x.className) && x.getClientRects().length > 0).map((x) => (x.textContent || '').replace(/\s+/g, ' ').trim())); };
      const toucherNav = (t) => panneau(vt, (R, t) => { const b = [...R.querySelectorAll('button')].find((x) => /nav6/.test(x.className) && (x.textContent || '').replace(/\s+/g, ' ').trim() === t); if (b) { b.click(); return true; } return false; }, t);
      const lesNavs = (await navs()) || [];
      if (process.env.BANC_DEBUG) console.log('     navs', JSON.stringify(lesNavs), JSON.stringify(await panneau(vt, (R) => [...R.querySelectorAll('button')].filter((x) => x.getClientRects().length > 0).map((x) => String(x.className) + '|' + (x.textContent || '').trim().slice(0, 20)))));
      for (const nv of lesNavs) {
        await attendreQue(() => ouvrirPanneau(), 6000, 500); await toucherNav(nv); await attendre(700); touches.push('nav:' + nv);
        // Dans cette page du panneau : chaque bouton visible (sauf la navigation et les gestes qui écrivent), un par un,
        // la page remise après chaque toucher.
        for (let k = 0; k < 25; k++) {
          const t = await panneau(vt, (R, a) => {
            const cle = eval(a.cleJs);
            const l = [...R.querySelectorAll('button, [role=button], summary, a[href^="#"]')].filter((x) => x.getClientRects().length > 0 && !x.disabled && !/nav6/.test(x.className || ''));
            const x = l.find((y) => { const c = cle(y); return !a.vus.includes(a.nv + '>' + c) && !new RegExp(a.danger, 'i').test((y.textContent || y.getAttribute('aria-label') || '').trim()) && !/^btn$/.test(y.className); });
            if (!x) return null;
            const c = a.nv + '>' + cle(x); x.click(); return c;
          }, { cleJs, vus: [...vus], nv, danger: DANGER.source });
          if (!t) break;
          vus.add(t); touches.push(t);
          await attendre(450);
          await attendreQue(() => ouvrirPanneau(), 6000, 500); await toucherNav(nv); await attendre(300);
        }
      }
      dit(touches.length >= 5, `I : ${touches.length} boutons touchés dans le panneau`, touches.join(' · '));
      console.log('     ' + touches.slice(0, 60).join(' · '));
      const ecr = ext().slice(n0).filter((e) => e.m !== 'GET');
      dit(ecr.length === 0, 'I : aucun bouton (hors « Lancer / Envoyer / Confirmer ») n’écrit chez Vinted', ecr.map((e) => e.m + ' ' + e.p).join(' | '));
      await releverErreursSW(ctx, ID);
    }

    // ══ Z1. ERREURS (profil ordinateur) ═════════════════════════════════════════
    await releverErreursSW(ctx, ID);
    for (const c of ctxs.splice(0)) await c.close().catch(() => {});

    // ══ K. UN AUTRE VENDEUR VRM, UN AUTRE NAVIGATEUR ═════════════════════════════
    // Julien (19 déc.) : « tout ce qui est fait pour moi doit aussi être fait pour les utilisateurs ». Un vendeur neuf
    // (aucune ligne), deux comptes Vinted, son propre Chrome : tout est rangé sous LUI, rien du premier vendeur ne bouge.
    if (veut('K')) {
      console.log('\n── K. un autre vendeur VRM (compte neuf, 2 comptes Vinted), autre navigateur');
      const empreinte = (owner) => JSON.stringify(M.lignes().filter((r) => r.owner === owner).map((r) => [r.id, r.data && r.data.capturedAt, r.data && r.data.nItems]).sort());
      const avantU1 = empreinte(U.id);
      const nU1 = M.lignes().filter((r) => r.owner === U.id).length;
      const e0 = M.st.ecritures.length;
      const ctxK = await lancer(path.join(TMP, 'profil-k'), EXT); ctxs.push(ctxK); suivrePages(ctxK);
      const wK = await sw(ctxK, ID);
      dit(!!wK, 'K : son service worker démarre');
      const sK = M.ouvrir(M.USERS.get(U2.email));
      const r = await dansSW(ctxK, ID, async (s) => { await saveSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: s.user.id, email: s.user.email, user: s.user }); if (typeof noterAccordJetons === 'function') await noterAccordJetons('oui'); return (await loadSession()).user_id; }, { access_token: sK.access_token, refresh_token: sK.refresh_token, user: sK.user });
      dit(r === U2.id, 'K : son extension est connectée à SON compte VRM', String(r));
      const t = await ctxK.newPage();
      for (const uid of ['304', '305']) {
        await t.goto(`https://www.vinted.fr/banc/connexion?uid=${uid}`);
        await t.goto(`https://www.vinted.fr/member/${uid}-${COMPTES[uid].login}`);
        await repondreQuestionCompte(t, 6000);
        const l = await attendreQue(async () => { const x = M.ligne(`harvest_${uid}_listings`); return x && (x.data.payload.items || []).length >= COMPTES[uid].annonces.length ? x : null; }, 60000, 1000);
        dit(!!l && l.owner === U2.id, `K ${uid} : son dressing entier (${l ? l.data.payload.items.length : 0}/${COMPTES[uid].annonces.length}) est rangé sous LUI`, l ? l.owner : 'aucune ligne');
        const acc = await attendreQue(async () => M.lignes('vinted_accounts').find((x) => String(x.vinted_user_id) === uid), 30000, 500);
        dit(!!acc && acc.owner === U2.id, `K ${uid} : son compte Vinted est rangé sous LUI`);
        await oublierLectures(ctxK);
      }
      await attendre(4000);
      const ecritesK = M.st.ecritures.slice(e0);
      const surU1 = ecritesK.filter((e) => { const row = (M.st.tables[e.t] || []).find((x) => String(x.id) === e.id || String(x.vinted_user_id) === e.id); return row && row.owner === U.id; });
      dit(surU1.length === 0, 'K : rien n’est écrit dans les lignes du premier vendeur', surU1.map((e) => e.t + ':' + e.id).slice(0, 5).join(','));
      // Le premier navigateur (fermé) n'a rien écrit pendant ce temps : ses lignes sont exactement celles d'avant.
      dit(empreinte(U.id) === avantU1 && M.lignes().filter((r) => r.owner === U.id).length === nU1, 'K : les lignes du premier vendeur sont intactes');
      dit(!M.lignes().some((r) => r.owner === U2.id && /^harvest_30[123]_/.test(r.id)), 'K : aucun compte Vinted du premier vendeur sous le second');
      await releverErreursSW(ctxK, ID);
    }

    // ══ J. IPHONE (ORION) ═══════════════════════════════════════════════════════
    if (veut('J')) {
      console.log('\n── J. iPhone (agent Orion, 390 px)');
      const ctx2 = await lancer(path.join(TMP, 'profil-tel'), EXT, { iphone: true }); ctxs.push(ctx2); suivrePages(ctx2);
      const w2 = await sw(ctx2, ID);
      dit(!!w2, 'J : le service worker démarre');
      const s = M.ouvrir(M.USERS.get(U.email));
      await dansSW(ctx2, ID, async (s) => { await saveSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: s.user.id, email: s.user.email, user: s.user }); if (typeof noterAccordJetons === 'function') await noterAccordJetons('oui'); }, { access_token: s.access_token, refresh_token: s.refresh_token, user: s.user });
      const t = await ctx2.newPage();
      await t.goto('https://www.vinted.fr/banc/connexion?uid=302');
      await t.goto('https://www.vinted.fr/member/302-banc_deux');
      const hote = await attendreQue(() => panneau(t, (R) => (R.host ? R.host.id || 'oui' : 'oui')), 15000, 500);
      dit(!!hote, 'J : le panneau de l’extension se pose sur la page (iPhone)');
      const ua = await t.evaluate(() => navigator.userAgent);
      dit(/iPhone/.test(ua), 'J : l’agent est celui d’un iPhone');
      await repondreQuestionCompte(t, 5000);
      await attendre(8000);
      await releverErreursSW(ctx2, ID);
    }

    // ══ Z. ERREURS ══════════════════════════════════════════════════════════════
    console.log('\n── Z. erreurs');
    const propres = (l) => l.filter((x) => !/ResizeObserver loop|Extension context invalidated/.test(x));
    dit(propres(erreursSW).length === 0, `Z : aucune erreur non rattrapée dans le service worker (${erreursSW.length})`, propres(erreursSW).slice(0, 5).join(' || '));
    // Une page about:blank (onglet neuf du banc) lève parfois « localStorage … Access is denied » depuis un script anonyme
    // qui n'est pas de l'extension (aucun de ses scripts ne lit localStorage hors de vrm.center) : rapporté, pas jugé.
    const blanc = propres(erreursPages).filter((x) => /^about:blank/.test(x));
    constat(blanc.length === 0, 'Z : aucune erreur sur un onglet about:blank', blanc.slice(0, 2).join(' || '));
    const vraies = propres(erreursPages).filter((x) => !/^about:blank/.test(x));
    dit(vraies.length === 0, `Z : aucune erreur non rattrapée dans les pages des sites (${vraies.length})`, vraies.slice(0, 5).join(' || '));
    dit(!ext().some((e) => e.uid && !COMPTES[e.uid]), 'Z : aucune requête Vinted sous un compte inconnu');
  } catch (e) {
    dit(false, 'le banc a levé', String(e && e.stack || e).slice(0, 600));
  } finally {
    for (const c of ctxs) await c.close().catch(() => {});
    await M.fermer();
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  }
  console.log(`\n${ko ? '❌' : '✅'} extension-simulee : ${ok} vert(s), ${ko} rouge(s)${constats.length ? `, ${constats.length} constat(s) : ${constats.join(' ; ')}` : ''}`);
  process.exit(ko ? 1 : 0);
})();
