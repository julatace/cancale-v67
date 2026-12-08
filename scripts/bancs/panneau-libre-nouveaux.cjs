require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PANNEAU RESTE LIBRE PENDANT UNE TÂCHE · LE NOUVEAU EN SURBRILLANCE » — la VRAIE extension ZIPPÉE (8 déc., 5.579)
//
//  Julien, 8 déc. 07:49 (capture d'un onglet vinted.fr/inbox pendant une tâche : le voile « Cet onglet exécute vos tâches »
//  floutait TOUT, la pastille VRM comprise) : « par contre ne bloque pas aussi l'extension, je veux aussi que dans l'extension
//  les nouvelles infos qu'elle capte elle les mette en surbrillance ».
//
//  Vrai Chromium, `--load-extension` sur le dossier DÉZIPPÉ de public/VRM-extension.zip (ou `BANC_ZIP=<zip>`) : service worker
//  MV3, scripts de contenu, voile de l'onglet de travail posé par le VRAI `marquerOngletTravail`. Le réseau est servi par le
//  banc (une page vinted.fr inventée, rien ne sort). Seules doublures, dans le service worker : `etatSite` (connecté, compte
//  « 111 ») et `carteListes` (les listes captées, inventées — dépôt public) ; le panneau, le voile et le « déjà vu » sont
//  ceux de l'extension. La racine fermée du panneau est lue par le protocole de Chrome (DOM.getDocument pierce), les gestes
//  sont de VRAIS clics souris (isTrusted).
//   (a) voile posé : le point au centre de la pastille VRM est la pastille (elementFromPoint), pas le voile ; un vrai clic
//       ouvre le grand panneau ; ses onglets se touchent aussi ;
//   (b) Vinted reste retenu : le centre de la page est le voile, un vrai clic sur le bouton de Vinted n'arrive pas ;
//   (c) une capture avec 3 ventes nouvelles (2 n° jamais vus + 1 état changé) et 1 conversation nouvelle ⇒ « Ventes » porte
//       3, « Messages » 1 ; ouvrir Ventes ⇒ 3 rangées surlignées + « 3 nouveaux », compteur éteint, le « déjà vu » rangé
//       dans chrome.storage.local ; revenir ⇒ plus rien ;
//   (d) la même capture relue ⇒ rien de nouveau ; une capture PARTIELLE (une seule vente) ⇒ rien de nouveau.
//  (e) `arretferme` (Julien, 8 déc. : « quand j'ai fait les messages aux favoris et que je mets arrêter, l'onglet ne part pas ») :
//       une série de favoris en cours dans un onglet de travail OUVERT PAR VRM, une requête EN VOL ; SON vrai clic sur
//       « Tout arrêter » du voile ⇒ l'onglet reste tant que la requête est en vol, puis se ferme ; 2 min plus tard (horloge du
//       service worker avancée), un moteur qui redemande l'onglet de travail n'en rouvre aucun. Un onglet À LUI (adopté) n'est
//       jamais fermé : il est seulement déverrouillé (plus de voile, le bouton de Vinted répond).
//  Captures (deviceScaleFactor 1) : $BANC_CAPTURES (défaut scripts/bancs/captures/panneau-libre/).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const ZIP = path.resolve(process.env.BANC_ZIP || path.join(RACINE, 'public', 'VRM-extension.zip'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-libre') : path.join(__dirname, 'captures', 'panneau-libre');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-panneau-libre-'));
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const extId = (dir) => crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const attendreQue = async (fn, ms, pas = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await Promise.resolve().then(fn).catch(() => null); if (v) return v; await attendre(pas); } return null; };

const PAGE_VINTED = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Vinted</title></head><body style="margin:0;font:16px system-ui;background:#fff">'
  + '<header style="height:64px;border-bottom:1px solid #ddd;display:flex;align-items:center;padding:0 24px;font-weight:700;color:#09B1BA">Vinted (page du banc)</header>'
  + '<main style="padding:24px"><h1>Messages</h1><button id="vinted-bouton" style="position:fixed;left:calc(50% - 120px);top:calc(50% - 30px);width:240px;height:60px" onclick="window.__clicsVinted=(window.__clicsVinted||0)+1">Bouton de Vinted</button></main></body></html>';

// ── Les listes captées (inventées). Ventes : n° de transaction ; conversations : id + heure du dernier message.
const T0 = Date.now(), H = 3600000;
const vente = (tx, etat, i) => ({ tx, titre: `Paire banc ${tx.slice(-3)}`, prix: 50 + i * 5, photo: '', date: T0 - i * H, etat, vendue: true, num: '', bordereau: null });
const conv = (id, at, qui) => ({ conv: id, qui, texte: 'Bonjour', at, nonlu: false, photo: '' });
const LISTES = (ventes, convs) => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' },
  annonces: null, ventes: { lu: T0, total: ventes.length, liste: ventes }, messages: { lu: T0, liste: convs }, offres: [], automatisations: null, notifications: null, atelier: null, autres: null });
const L0 = LISTES([vente('91000000001', 'en_route', 1), vente('91000000002', 'a_expedier', 2)], [conv('5001', T0 - 2 * H, 'acheteur_a')]);
// Capture 2 : deux n° jamais vus, l'état de la 2 changé (à expédier ⇒ en route), une conversation neuve.
const L1 = LISTES([vente('91000000003', 'a_expedier', 0), vente('91000000004', 'a_expedier', 0), vente('91000000001', 'en_route', 1), vente('91000000002', 'en_route', 2)],
  [conv('5002', T0 - 60000, 'acheteur_b'), conv('5001', T0 - 2 * H, 'acheteur_a')]);
const LPART = LISTES([vente('91000000001', 'en_route', 1)], [conv('5001', T0 - 2 * H, 'acheteur_a')]);   // partielle : une seule vente
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: 'banc', code: 'banc', vrm: { ok: true, connecte: true, email: 'banc@exemple.test', cloisonne: true },
  site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 1, maxH: 50, j: 1, maxJ: 200, complet: true }, favoris: null },
  flux: { okAt: T0 - 60000 }, liens: [], capteCoupe: false };

let lancement = 0;
async function lancer() {
  const n = ++lancement;
  const d = path.join(TMP, 'dezip-' + n);
  fs.mkdirSync(d, { recursive: true });
  execFileSync('unzip', ['-q', ZIP, '-d', d]);
  const dossiers = fs.readdirSync(d);
  const ext = path.join(d, dossiers[0]);
  dit(dossiers.length === 1 && fs.existsSync(path.join(ext, 'manifest.json')), `le zip se dézippe en UN dossier (${dossiers.join(', ')})`);
  const version = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8')).version;
  console.log(`extension ${version} (${path.relative(RACINE, ZIP) || ZIP})`);
  ETAT.version = ETAT.code = version;   // la version de l'extension chargée (pas d'avis « ancienne version » sur les captures)
  const id = extId(ext);
  const args = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-extension-debugging', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`];
  const ctx = await pw.chromium.launchPersistentContext(path.join(TMP, 'profil-' + n), { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1512, height: 900 }, deviceScaleFactor: 1, args });
  await ctx.route(/^https?:\/\//, (r) => {
    const u = r.request().url();
    if (/^https:\/\/www\.vinted\.fr\//.test(u)) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE_VINTED });
    if (/\.supabase\.co\//.test(u)) return r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"banc"}' });
    if (/^https:\/\/vrm\.center\//.test(u)) return r.fulfill({ status: 404, body: '' });
    return r.abort();
  });
  return { ctx, id };
}
async function sw(ctx, id, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${id}/`)).reverse()) {
      const pret = await Promise.race([s.evaluate(() => typeof marquerOngletTravail === 'function' && typeof carteListes === 'function').catch(() => false), attendre(1500).then(() => false)]);
      if (pret) return s;
    }
    await attendre(200);
  }
  return null;
}
// Les doublures du service worker (reposées avant chaque geste : un réveil du worker les effacerait).
const poser = (w, L) => w.evaluate(({ L, E }) => { globalThis.__bancL = L; globalThis.etatSite = async () => JSON.parse(JSON.stringify(E)); globalThis.carteListes = async () => JSON.parse(JSON.stringify(globalThis.__bancL)); return true; }, { L, E: ETAT });

// La racine FERMÉE du panneau, lue par le protocole de Chrome.
async function lirePanneau(cdp, sel) {
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  let hote = null;
  const chercher = (n) => { if (hote || !n) return; if (n.nodeName === 'DIV' && Array.isArray(n.attributes) && n.attributes.includes('id') && n.attributes[n.attributes.indexOf('id') + 1] === 'vrm-badge') { hote = n; return; } for (const c of (n.children || [])) chercher(c); };
  chercher(root);
  if (!hote || !hote.shadowRoots || !hote.shadowRoots[0]) return null;
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: hote.shadowRoots[0].nodeId, selector: sel });
  const out = [];
  for (const nid of nodeIds) {
    const { attributes } = await cdp.send('DOM.getAttributes', { nodeId: nid });
    const a = {}; for (let i = 0; i < attributes.length; i += 2) a[attributes[i]] = attributes[i + 1];
    let centre = null; try { const { model } = await cdp.send('DOM.getBoxModel', { nodeId: nid }); const q = model.border; centre = { x: (q[0] + q[4]) / 2, y: (q[1] + q[5]) / 2 }; } catch (_) {}
    let texte = ''; try { const { outerHTML } = await cdp.send('DOM.getOuterHTML', { nodeId: nid }); texte = outerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); } catch (_) {}
    out.push({ a, centre, texte });
  }
  return out;
}
const cliquer = async (pg, x, y) => { await pg.mouse.move(x - 3, y - 3); await pg.mouse.move(x, y); await pg.mouse.click(x, y); };
async function toucher(pg, cdp, sel) {
  const l = await lirePanneau(cdp, sel);
  const b = l && l.find((x) => x.centre);
  if (!b) return false;
  const quoi = await pg.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return e ? e.id || e.tagName : null; }, b.centre);
  await cliquer(pg, b.centre.x, b.centre.y);
  await attendre(600);
  return quoi;
}
const compteur = async (cdp, onglet) => { const l = await lirePanneau(cdp, `.vx6 [data-onglet-b="${onglet}"] .nv8n`); return l && l[0] ? Number(l[0].a['data-nouveaux']) : 0; };

// ── (e) SON arrêt ferme l'onglet de travail ouvert par VRM ; un onglet à lui est seulement déverrouillé.
const serieFavoris = (w, tabId, adopte) => w.evaluate(async ({ tabId, adopte }) => {
  const now = Date.now();
  await poserOngletTravail({ tabId, fenetre: null, uid: '111', depuis: now, maj: now, occupe: 0, serie: now, ...(adopte ? { adopte: true } : {}) });
  await marquerOngletTravail(tabId, '');
  await poserEtatFavorisCarte({ v: 1, uid: '111', actif: true, debut: now, total: 3, sel: ['n1', 'n2', 'n3'], file: { total: 3, envoyes: 1 } });
  _favorisCarteEnVol = true;   // une requête EN VOL (le tour des favoris n'est pas fini)
  return true;
}, { tabId, adopte });
const voileArreter = async (pg) => {
  const b = await pg.evaluate(() => { const h = document.getElementById('vrm-travail'); const x = h && h.shadowRoot && h.shadowRoot.querySelector('[data-arreter]'); if (!x) return null; const r = x.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (!b) return false;
  await cliquer(pg, b.x, b.y);
  return true;
};
async function arretFerme() {
  console.log('\n── (e) SON arrêt ferme l’onglet de travail');
  const { ctx, id } = await lancer();
  try {
    const w = await sw(ctx, id);
    if (!w) { dit(false, '(e) le service worker démarre'); return; }
    const lui = ctx.pages()[0] || await ctx.newPage();
    await lui.goto('https://www.vinted.fr/catalog').catch(() => {});
    // L'onglet de travail OUVERT PAR VRM : pour VRM, c'est le mémo sans `adopte` qui le dit (un onglet créé par
    //    chrome.tabs.create n'est pas servi par le banc — Playwright ne s'y attache pas : il est donc ouvert ici, puis remis
    //    au mémo comme `ouvrirOngletTravail` le fait).
    const travail = await ctx.newPage();
    await travail.goto('https://www.vinted.fr/inbox').catch(() => {});
    const tid = await w.evaluate(async () => (await chrome.tabs.query({ url: 'https://www.vinted.fr/inbox*' }))[0].id);
    await attendreQue(() => travail.evaluate(() => document.readyState === 'complete'), 8000);
    await serieFavoris(w, tid, false);
    await attendreQue(() => travail.evaluate(() => !!document.getElementById('vrm-travail')), 8000);
    await travail.bringToFront();
    await attendre(500);
    dit(await voileArreter(travail), '(e) SON vrai clic sur « Tout arrêter » du voile');
    await attendre(2000);
    const pendant = await w.evaluate(async (t) => { try { await chrome.tabs.get(t); return true; } catch (_) { return false; } }, tid);
    dit(pendant, '(e) la requête en vol n’est pas coupée : l’onglet reste tant qu’elle n’est pas finie');
    await w.evaluate(() => { _favorisCarteEnVol = false; });   // la requête finit (son résultat noté comme d'habitude)
    const parti = await attendreQue(() => w.evaluate(async (t) => { try { await chrome.tabs.get(t); return false; } catch (_) { return true; } }, tid), 6000);
    dit(!!parti, '(e) puis l’onglet de travail ouvert par VRM se FERME');
    await lui.screenshot({ path: path.join(SORTIE, '5-apres-arret.png') }).catch(() => {});
    // 2 minutes plus tard (horloge du service worker avancée) : un moteur redemande l'onglet de travail ⇒ aucun n'est rouvert.
    const avant = await w.evaluate(async () => (await chrome.tabs.query({})).length);
    const r = await w.evaluate(async () => {
      const vrai = Date.now; Date.now = () => vrai() + 2 * 60000;
      try { const ot = await ongletTravailVinted({ domain: 'www.vinted.fr', vinted_user_id: '111' }, '111'); await tickFavorisCarte().catch(() => {}); return ot; } finally { Date.now = vrai; }
    }).catch((e) => ({ erreur: String(e) }));
    await attendre(1500);
    const apres = await w.evaluate(async () => (await chrome.tabs.query({})).length);
    dit(!(r && r.tabId != null) && apres === avant, '(e) 2 min plus tard, rien ne rouvre d’onglet de travail', JSON.stringify({ r, avant, apres }));
    // ── Un onglet À LUI (adopté) : seulement déverrouillé.
    const tLui = await w.evaluate(async () => (await chrome.tabs.query({ url: 'https://www.vinted.fr/catalog*' }))[0].id);
    await w.evaluate(async () => { const m = (await chrome.storage.local.get('vrmOngletTravail')).vrmOngletTravail || {}; m.arretParLui = 0; await chrome.storage.local.set({ vrmOngletTravail: m }); });
    await serieFavoris(w, tLui, true);
    await attendreQue(() => lui.evaluate(() => !!document.getElementById('vrm-travail')), 8000);
    await lui.bringToFront(); await attendre(400);
    await cliquer(lui, 300, 450); await attendre(200);
    dit((await lui.evaluate(() => window.__clicsVinted || 0)) === 0, '(e) son onglet adopté est verrouillé pendant la série');
    await voileArreter(lui);
    await attendre(800);
    await w.evaluate(() => { _favorisCarteEnVol = false; });
    const libre = await attendreQue(() => lui.evaluate(() => !document.getElementById('vrm-travail')), 6000);
    const encore = await w.evaluate(async (t) => { try { await chrome.tabs.get(t); return true; } catch (_) { return false; } }, tLui);
    dit(encore, '(e) un onglet À LUI n’est jamais fermé');
    dit(!!libre, '(e) … il est seulement déverrouillé (le voile s’en va)');
    const b = await lui.evaluate(() => { const r = document.getElementById('vinted-bouton').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await cliquer(lui, b.x, b.y); await attendre(300);
    dit((await lui.evaluate(() => window.__clicsVinted || 0)) === 1, '(e) … et le bouton de Vinted répond à nouveau');
    await lui.screenshot({ path: path.join(SORTIE, '6-onglet-a-lui-deverrouille.png') }).catch(() => {});
  } finally { await ctx.close().catch(() => {}); }
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  fs.mkdirSync(SORTIE, { recursive: true });
  const { ctx, id } = await lancer();
  try {
    const w = await sw(ctx, id);
    dit(!!w, 'le service worker de la vraie extension démarre');
    if (!w) return;
    await poser(w, L0);
    const pg = ctx.pages()[0] || await ctx.newPage();
    await pg.goto('https://www.vinted.fr/inbox').catch(() => {});
    const cdp = await ctx.newCDPSession(pg);
    const badge = await attendreQue(() => pg.evaluate(() => !!document.getElementById('vrm-badge')), 15000);
    dit(!!badge, 'la pastille VRM est posée sur la page');
    // ── Le verrou : le VRAI voile de l'onglet de travail.
    const pose = await w.evaluate(async () => { const t = (await chrome.tabs.query({ url: 'https://www.vinted.fr/*' }))[0]; await marquerOngletTravail(t.id, ''); return t.id; }).catch((e) => String(e));
    const voile = await attendreQue(() => pg.evaluate(() => !!document.getElementById('vrm-travail')), 8000);
    dit(!!voile, 'le voile « Cet onglet exécute vos tâches » est posé', String(pose));
    await attendre(900);
    await pg.screenshot({ path: path.join(SORTIE, '1-verrou-pastille.png') }).catch(() => {});
    // ── (b) Vinted retenu.
    const centrePage = await pg.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e ? e.id || e.tagName : null; });
    dit(centrePage === 'vrm-travail', '(b) le centre de la page Vinted est sous le voile', centrePage);
    await cliquer(pg, 756, 450); await attendre(300);
    const clicsVinted = await pg.evaluate(() => window.__clicsVinted || 0);
    dit(clicsVinted === 0, '(b) un vrai clic sur le bouton de Vinted n’arrive pas pendant la tâche', `clics reçus : ${clicsVinted}`);
    await pg.keyboard.press('Tab').catch(() => {});
    // ── (a) la pastille VRM au-dessus du voile, touchable.
    const pastille = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').getBoundingClientRect(); const x = r.right - 22, y = r.bottom - 22; const e = document.elementFromPoint(x, y); return { x, y, ici: e ? e.id || e.tagName : null }; });
    dit(pastille.ici === 'vrm-badge', '(a) au centre de la pastille VRM, c’est la pastille (pas le voile)', JSON.stringify(pastille));
    const zs = await pg.evaluate(() => ({ badge: Number(getComputedStyle(document.getElementById('vrm-badge')).zIndex), voile: Number(getComputedStyle(document.getElementById('vrm-travail')).zIndex) }));
    dit(zs.badge > zs.voile, '(a) la pastille est AU-DESSUS du voile (pas dans la couche floutée)', JSON.stringify(zs));
    await poser(w, L0);
    await cliquer(pg, pastille.x, pastille.y);
    const grand = await attendreQue(async () => { const l = await lirePanneau(cdp, '.carte.on[data-grand] .vx6'); return l && l.length ? l : null; }, 10000);
    dit(!!grand, '(a) un vrai clic sur la pastille ouvre le grand panneau pendant la tâche');
    await attendreQue(async () => { const l = await lirePanneau(cdp, '.vx6 [data-onglet-b="ventes"]'); return l && l.length; }, 6000);
    await attendre(800);
    // ── (c) la première lecture devient le « déjà vu » : rien n'est nouveau.
    dit((await compteur(cdp, 'ventes')) === 0 && (await compteur(cdp, 'messages')) === 0, '(c) la première lecture ne marque rien de nouveau (elle devient le déjà vu)');
    // Une capture avec du nouveau, relue par « Mettre à jour » (vrai clic dans le panneau, au-dessus du voile).
    await poser(w, L1);
    const ouMaj = await toucher(pg, cdp, '[data-vx-maj]');
    dit(ouMaj === 'vrm-badge', '(a) « Mettre à jour » du panneau se touche pendant la tâche', String(ouMaj));
    const nV = await attendreQue(() => compteur(cdp, 'ventes'), 6000);
    const nM = await compteur(cdp, 'messages');
    dit(nV === 3, '(c) « Ventes » porte 3 nouveaux (2 n° jamais vus + 1 état changé)', `ventes=${nV}`);
    dit(nM === 1, '(c) « Messages » porte 1 nouveau', `messages=${nM}`);
    await pg.screenshot({ path: path.join(SORTIE, '2-compteurs.png') }).catch(() => {});
    const ouV = await toucher(pg, cdp, '.vx6 [data-onglet-b="ventes"]');
    dit(ouV === 'vrm-badge', '(a) l’onglet « Ventes » du panneau se touche', String(ouV));
    const surl = await attendreQue(async () => { const l = await lirePanneau(cdp, 'li[data-nouveau]'); return l && l.length ? l : null; }, 5000) || [];
    const txs = (await lirePanneau(cdp, 'li[data-nouveau] [data-vente]') || []).map((x) => x.a['data-vente']).sort();
    dit(surl.length === 3 && JSON.stringify(txs) === JSON.stringify(['91000000002', '91000000003', '91000000004']), '(c) Ventes ouvert : les 3 rangées nouvelles (par n° de transaction) sont surlignées, pas la 4ᵉ', JSON.stringify(txs));
    const puce = await lirePanneau(cdp, '[data-nouveaux-vus]');
    dit(puce && puce[0] && puce[0].a['data-nouveaux-vus'] === '3', '(c) la puce « 3 nouveaux » est montrée', puce && puce[0] ? puce[0].texte : 'absente');
    dit((await compteur(cdp, 'ventes')) === 0, '(c) le compteur de « Ventes » s’éteint une fois la liste ouverte');
    const range = await w.evaluate(async () => (await chrome.storage.local.get('vrmPanneauVu')).vrmPanneauVu || null);
    const vuV = range && range['vinted:111'] && range['vinted:111'].ventes;
    dit(!!vuV && ['91000000001', '91000000002', '91000000003', '91000000004'].every((t) => vuV[t]) && vuV['91000000002'] === 'en_route', '(c) le « déjà vu » est rangé dans chrome.storage.local (n° et état)', JSON.stringify(vuV));
    await pg.screenshot({ path: path.join(SORTIE, '3-ventes-surlignees.png') }).catch(() => {});
    // Revenir : plus rien.
    await toucher(pg, cdp, '.vx6 [data-onglet-b="accueil"]');
    await toucher(pg, cdp, '.vx6 [data-onglet-b="ventes"]');
    const apres = await lirePanneau(cdp, 'li[data-nouveau]');
    dit(apres && apres.length === 0, '(c) rouvrir Ventes : plus aucune rangée surlignée', apres ? String(apres.length) : 'illisible');
    // ── (d) la même capture relue ⇒ rien de nouveau ; une capture partielle ⇒ rien de nouveau.
    await poser(w, L1);
    await toucher(pg, cdp, '.vx6 [data-onglet-b="accueil"]');
    await toucher(pg, cdp, '[data-vx-maj]');
    await attendre(800);
    dit((await compteur(cdp, 'ventes')) === 0, '(d) la même capture relue : « Ventes » ne porte rien de nouveau');
    dit((await compteur(cdp, 'messages')) === 1, '(d) … « Messages » garde son 1 (pas encore regardé)');
    await poser(w, LPART);
    await toucher(pg, cdp, '[data-vx-maj]');
    await attendre(800);
    dit((await compteur(cdp, 'ventes')) === 0, '(d) une capture PARTIELLE (une seule vente) ne marque rien de nouveau');
    const range2 = await w.evaluate(async () => (await chrome.storage.local.get('vrmPanneauVu')).vrmPanneauVu || null);
    dit(range2 && Object.keys(range2['vinted:111'].ventes).length === 4, '(d) la capture partielle n’efface rien du déjà vu', JSON.stringify(range2 && range2['vinted:111'].ventes));
    await poser(w, L1);
    await toucher(pg, cdp, '[data-vx-maj]');
    await attendre(800);
    await toucher(pg, cdp, '.vx6 [data-onglet-b="messages"]');
    const convs = (await lirePanneau(cdp, 'li[data-nouveau] [data-conv]') || []).map((x) => x.a['data-conv']);
    dit(JSON.stringify(convs) === '["5002"]', '(c) Messages ouvert : la conversation nouvelle (par son id) est surlignée', JSON.stringify(convs));
    await pg.screenshot({ path: path.join(SORTIE, '4-messages-surligne.png') }).catch(() => {});
    // Le voile tient toujours, Vinted toujours retenu.
    const encore = await pg.evaluate(() => { const v = document.getElementById('vrm-travail'); return !!v && !v.hidden && v.style.display !== 'none'; });
    dit(encore, '(b) le voile est toujours là après les gestes dans le panneau');
    await cliquer(pg, 300, 450); await attendre(200);
    dit((await pg.evaluate(() => window.__clicsVinted || 0)) === 0, '(b) Vinted toujours retenu après les gestes dans le panneau');
    // La page de l'extension (icône, menu « État de l'extension ») reste joignable pendant la tâche.
    const pop = await ctx.newPage();
    await pop.goto(`chrome-extension://${id}/popup.html?mode=onglet&vue=etat`).catch(() => {});
    const corps = await attendreQue(() => pop.evaluate(() => (document.body && document.body.innerText.trim().length) || 0), 5000);
    dit(!!corps, 'la fenêtre de l’extension (popup.html) s’ouvre pendant la tâche');
    await pop.close().catch(() => {});
  } finally { await ctx.close().catch(() => {}); }
  await arretFerme();
  console.log(`\n${ok} ✅ · ${ko} ❌ · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc : ' + (e && e.stack || e)); process.exit(1); });
