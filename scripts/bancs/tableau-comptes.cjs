#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ÉTAT DES COMPTES » (5 déc., lot sante-comptes) — chaque compte, dans la vraie app rendue
//  Le vrai `dist/` servi par le monde du banc (_e2e-monde.cjs), une session posée, des données INVENTÉES (aucune
//  donnée réelle) ; l'extension SIMULÉE par le pont de bridge.js (la forme de `etatPourApp`, comme brancher-vrm).
//  Trois scènes, à 390 tactile et 1512, clair et sombre :
//    tableau  un compte sain (ouvert ici, 12/50, 40/190, 3/15 favoris) · un lu il y a 30 h · une vérification Vinted ·
//             un compte jamais lu sans compteur (inconnu) · eBay délié ;
//    pause    la même chose pendant une pause 429 (reprise à l'heure posée, code, demande « favoris », requête « — ») ;
//    inconnu  aucune extension, aucun compteur publié : tout ce qui n'est pas su s'écrit « — » avec sa raison.
//  Juge des data-* (jamais un libellé), les débordements, les cibles ≥ 44 px, aucune teinte verte/orange/bleue, un
//  geste en un toucher (Ouvrir Vinted ouvre vinted.fr, Relier eBay mène à l'espace eBay).
//    BANC_CAPTURE=livraison/sante-comptes node scripts/bancs/tableau-comptes.cjs     (après npm run build)
//    SCENARIOS=pause node scripts/bancs/tableau-comptes.cjs ;  BANC_DIST=<dist d'un autre arbre> pour juger l'avant
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4873;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE ? path.resolve(process.env.BANC_CAPTURE) : '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-tableau-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002', C = '41000003', D = '41000004', E = '41000005', F = '41000006';
const NAV = 'aaaaaaaaaaaaaaaa';
const VERSION = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;
const MIN = 60000, H = 3600000;
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

// Ce que l'extension RÉPOND (la forme de `etatPourApp`, background.js) ; `inconnu` : aucune extension.
function etatPont(sc, t) {
  if (sc === 'inconnu') return null;
  const pause = sc === 'pause' ? t + 12 * MIN : null;
  return { ok: true, version: VERSION, code: VERSION, ext: 'abcdefghijklmnopabcdefghijklmnop',
    vrm: { ok: true, connecte: true, expiree: false, email: U.email, user_id: U.id, cloisonne: true },
    vinted: { uid: A, login: 'boutique_a' }, cmds: {}, fileReseau: [], rapport: true, origine: 'zip', capte: { coupe: false },
    ici: { v: 1, appareil: NAV, onglets: { vinted: 1, leboncoin: 0, vestiaire: 0 }, comptesOnglets: [A], vus: { vinted: { [A]: t - 3 * MIN } }, verrou: null, ouverture: null },
    direct: { tout: 0, action: null, arret: null },
    ...(pause ? { pause: { jusqua: pause } } : {}),
    sante: { v: 1, at: t, comptes: [
      { uid: A, nom: 'boutique_a', h: 12, maxH: 50, j: 40, maxJ: 190, favH: 3, favJour: 9, favMaxH: 15, pauseJusqua: pause, pauseStatut: pause ? 429 : null, sante: pause ? { etat: 'pause', raison: 'pause_vinted', jusqua: pause } : { etat: 'bon', raison: 'bon' } },
      { uid: B, nom: 'atelier_b', h: 0, maxH: 50, j: 0, maxJ: 190, favH: 0, favJour: 0, favMaxH: 15, pauseJusqua: pause, pauseStatut: pause ? 429 : null, sante: { etat: 'bon', raison: 'bon' } },
      { uid: C, nom: 'dressing_c', h: 2, maxH: 50, j: 5, maxJ: 190, favH: 0, favJour: 0, favMaxH: 15, pauseJusqua: pause, pauseStatut: pause ? 429 : null, arret: { quoi: 'captcha', depuis: t - 10 * MIN }, sante: { etat: 'pause', raison: 'captcha' } },
    ] } };
}
let M;
function semer(sc) {
  const t = Date.now();
  const T = M.st.tables;
  T.app_data = T.app_data.filter((r) => !/^(actions_compte_|ext_appareil_|presence_|harvest_|ebay_comptes|ebay_orders|panel_diag_capture|panel_comptes_etat)/.test(r.id));
  T.vinted_accounts = [A, B, C, D, E, F].map((u, i) => ({ vinted_user_id: u, login: ['boutique_a', 'atelier_b', 'dressing_c', 'inconnu_d', 'vendeuse_e', 'compte_f'][i], domain: 'www.vinted.fr', owner: U.id }));
  const ligne = (id, data, at = t) => T.app_data.push({ id, owner: U.id, updated_at: new Date(at).toISOString(), data, meta: data && data.atMs ? { atMs: String(data.atMs), ver: data.ver } : {} });
  // eBay : le compte principal, DÉLIÉ (relié puis déconnecté), sa dernière lecture de commandes il y a 5 h.
  ligne('ebay_comptes', { comptes: [{ principal: true, pseudo: 'ebay_pro', type: 'pro', site: 'EBAY_FR', deconnecteLe: t - 2 * H }] });
  ligne('ebay_orders', { capturedAt: new Date(t - 5 * H).toISOString(), orders: [] }, t - 5 * H);
  if (sc === 'inconnu') return;
  // L'état de chaque compte chez Vinted (`panel_comptes_etat`, la forme de PR #1785 : `restriction = { sorte, jusqua:
  // 'AAAA-MM-JJ', depuis, vu, preuve, fin? }`) : A une restriction LEVÉE (fin posée), E RESTREINT jusqu'à J+4 (« 09 12 2026 »
  // chez Julien, ici relatif au jour du banc), F SUSPENDU ; B et C « actif » sans champ (extension d'avant) et D absent : pas su.
  const fin = jourParis(t + 4 * 24 * H), iso = (ms) => new Date(ms).toISOString();
  const rst = (o) => ({ sorte: 'restreint', jusqua: fin, depuis: iso(t - 2 * H), vu: iso(t - H), preuve: 'bandeau', ...o });
  ligne('panel_comptes_etat', { comptes: { [A]: { etat: 'actif', at: iso(t), restriction: rst({ jusqua: jourParis(t - 24 * H), fin: iso(t - H) }) }, [B]: { etat: 'actif', at: iso(t) }, [C]: { etat: 'actif' },
    [E]: { etat: 'actif', at: iso(t), restriction: rst() }, [F]: { etat: 'actif', at: iso(t), restriction: rst({ sorte: 'suspendu', jusqua: null }) } } });
  // Les lectures Vinted (la vraie trace : `harvest_*`) : A il y a 3 min, B il y a 30 h, C il y a 2 h ; D jamais.
  for (const [u, age] of [[A, 3 * MIN], [B, 30 * H], [C, 2 * H]]) ligne(`harvest_${u}_listings`, { capturedAt: new Date(t - age).toISOString(), nItems: 3, payload: { items: [] } }, t - age);
  // Les compteurs publiés par l'extension (`actions_compte_{uid}_{navigateur}`) — D n'en a aucun (inconnu).
  const heures = (n) => Array.from({ length: n }, (_, i) => t - (i + 1) * 2 * MIN);
  const jauge = (u, n, nJour, plus = {}) => ligne(`actions_compte_${u}_${NAV}`, { uid: u, nav: NAV, ts: heures(n), lec: [], at: new Date(t).toISOString(), max: 50, reserve: 5, maxLectures: 20, jour: { d: jourParis(t), n: nJour }, parJour: 200, maxJour: 190, v: VERSION, ...plus });
  jauge(A, 12, 40); jauge(B, 0, 0); jauge(C, 2, 5, { captcha: t - 10 * MIN, arret: 'captcha' });
  ligne(`ext_appareil_${NAV}`, { ver: VERSION, atMs: t - MIN, appareil: { nav: 'chrome', systeme: 'mac' }, vus: { vinted: { [A]: t - 3 * MIN } } });
  // La pause : le diagnostic la range aussi (`rates.vinted_pause` : code, famille, minutes, heure) — sans la requête.
  if (sc === 'pause') ligne('panel_diag_capture', { n: {}, rates: { vinted_pause: { statut: 429, niveau: 2, minutes: 15, quoi: 'favoris', at: new Date(t - 3 * MIN).toISOString() } }, majAt: new Date(t).toISOString(), ver: VERSION });
}
async function contexte(nav, sc, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, etat }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
    window.__ouverts = [];
    window.open = (u) => { window.__ouverts.push(String(u)); return null; };
    if (!etat) return;
    window.addEventListener('message', (e) => {
      const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object') return;
      if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: etat.version, id: etat.ext }, '*');
      else if (d.__vmr === 'etat' && d.reqId) window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: etat }, '*');
      else if (d.reqId && typeof d.__vmr === 'string' && !/:result$/.test(d.__vmr)) window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: null }, '*');
    });
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, etat: etatPont(sc, Date.now()) });
  return ctx;
}
// Ce que le tableau montre, lu sur ses data-* (et les couleurs calculées).
const lireTableau = (pg) => pg.evaluate(() => {
  const r = document.querySelector('[data-tableau-comptes]');
  if (!r) return null;
  // (14 déc., simplifier-reglages) Une rangée par compte : le détail (statut, faits, jauges et leurs « — · raison ») se déplie en
  // touchant la rangée. Le banc le DÉPLIE comme le doigt, puis juge la même règle sur ce qui est montré (rien n'est relâché).
  for (const d of r.querySelectorAll('details.n-tc-repli')) d.open = true;
  const de = document.documentElement;
  const vis = (x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const cibles = [...r.querySelectorAll('button, a[href], summary, [role="button"]')].filter(vis).map((x) => ({ h: Math.round(x.getBoundingClientRect().height), t: (x.innerText || '').trim().slice(0, 30) }));
  // Une teinte franche (verte, orange, bleue) hors des logos de sites : interdite (§7).
  const teinte = (c) => { const m = String(c).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m || (m[4] != null && Number(m[4]) < 0.15)) return null;
    const [R, G, B] = [m[1], m[2], m[3]].map((x) => Number(x) / 255); const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, dd = mx - mn;
    if (dd < 0.08) return null; const s = dd / (1 - Math.abs(2 * l - 1)); if (s < 0.35) return null;
    let h = mx === R ? ((G - B) / dd) % 6 : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4; h = (h * 60 + 360) % 360; return Math.round(h); };
  const couleurs = [];
  for (const x of r.querySelectorAll('*')) { if (x.closest('.n-logo-site')) continue; const cs = getComputedStyle(x);
    for (const p of ['color', 'backgroundColor', 'borderTopColor', 'borderLeftColor']) { const h = teinte(cs[p]); if (h != null && !(p.startsWith('border') && cs[p.replace('Color', 'Width')] === '0px')) couleurs.push(`${x.className || x.tagName}:${p}:${h}`); } }
  const ligne = (x) => ({ cle: x.getAttribute('data-tc-ligne'), ton: x.getAttribute('data-tc-ton'), cx: x.getAttribute('data-tc-connexion'), lu: x.getAttribute('data-tc-lu'), vieux: x.getAttribute('data-tc-lu-vieux'),
    frein: x.getAttribute('data-tc-frein'), jusqua: x.getAttribute('data-tc-frein-jusqua'), geste: x.getAttribute('data-tc-geste'), statut: x.getAttribute('data-tc-statut'), statutJusqua: x.getAttribute('data-tc-statut-jusqua'), bande: (x.querySelector('[data-tc-statut-bande]') || { getAttribute: () => '' }).getAttribute('data-tc-statut-bande'), bouton: !!x.querySelector('[data-tc-bouton]'),
    jauges: Object.fromEntries([...x.querySelectorAll('[data-tc-jauge]')].map((j) => [j.getAttribute('data-tc-jauge'), j.getAttribute('data-tc-jauge-etat') === 'lu' ? `${j.getAttribute('data-tc-n')}/${j.getAttribute('data-tc-max')}` : j.getAttribute('data-tc-jauge-etat') + ':' + (j.innerText || '').replace(/\s+/g, ' ').trim()])),
    texte: (x.innerText || '').replace(/\s+/g, ' ').trim() });
  const p = r.querySelector('[data-tc-pause]');
  const details = document.querySelector('[data-ext-details]');
  return { code: r.getAttribute('data-tc-code'), lignes: [...r.querySelectorAll('[data-tc-ligne]')].map(ligne),
    pause: p ? { jusqua: p.getAttribute('data-tc-pause'), statut: p.getAttribute('data-tc-pause-statut'), famille: p.getAttribute('data-tc-pause-famille'), req: p.getAttribute('data-tc-pause-req'), source: p.getAttribute('data-tc-pause-source'), texte: (p.innerText || '').replace(/\s+/g, ' ') } : null,
    replie: !!(details && details.contains(r)), deborde: de.scrollWidth - de.clientWidth, petites: cibles.filter((c) => c.h < 44), couleurs: couleurs.slice(0, 6),
    carteDeborde: [...r.querySelectorAll('.n-tc-carte, .n-tc-pause')].filter((c) => [...c.querySelectorAll('*')].some((k) => { const a = k.getBoundingClientRect(), b = c.getBoundingClientRect(); return vis(k) && (a.right > b.right + 1 || a.left < b.left - 1); })).length };
}).catch(() => null);
// La capture : le tableau seul à l'ordinateur ; au téléphone (l'app défile dans son propre conteneur, une capture d'élément
// plus haute que l'écran y sort blanche), une capture d'écran par hauteur d'écran, du haut du tableau à son bas : -1, -2…
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true });
  if (!/-390-/.test(nom)) { const el = await pg.$('[data-tableau-comptes]'); if (el) await el.screenshot({ path: path.join(CAPT, nom + '.png') }); return; }
  for (let k = 0; k < 8; k++) {
    const encore = await pg.evaluate((k) => {
      const r = document.querySelector('[data-tableau-comptes]'); if (!r) return false;
      let sc = r.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      sc = sc || document.scrollingElement;
      const pas = window.innerHeight - 200, haut = r.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) + sc.scrollTop - 100;
      sc.scrollTop = haut + k * pas;
      return haut + k * pas < haut + r.offsetHeight - 100;
    }, k).catch(() => false);
    if (!encore) break;
    await attendre(250);
    await pg.screenshot({ path: path.join(CAPT, `${nom}-${k + 1}.png`) });
  }
} catch (_) {} };

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const SCENARIOS = (process.env.SCENARIOS || 'tableau,pause,inconnu').split(',');
  try {
    for (const sc of SCENARIOS) for (const [mobile, sombre] of [[true, false], [true, true], [false, false], [false, true]]) {
      const nom = `${sc}-${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer(sc);
      const ctx = await contexte(nav, sc, { mobile, sombre }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      await pg.goto('https://vrm.center/?tab=extension', { waitUntil: 'domcontentloaded' });
      let e = null; const t0 = Date.now();
      while (Date.now() - t0 < 45000) { e = await lireTableau(pg); if (e && e.lignes.length >= 7 && e.lignes.every((l) => l.texte) && !e.lignes.some((l) => l.statut === 'lecture') && !e.lignes.some((l) => l.cx === 'lecture' || l.frein === 'lecture' || l.lu === 'lecture') && (sc !== 'pause' || (e.pause && e.pause.famille)) && (sc === 'inconnu' || e.lignes.some((l) => /Chrome/.test(l.texte) && l.cx === 'ici'))) break; await attendre(400); }
      await attendre(600); await photo(pg, nom);
      const L = (k) => (e && e.lignes.find((l) => l.cle === k)) || {};
      dit(!!e && !e.replie, `${nom} : « État des comptes » est sur la page « Brancher VRM », hors de « Détails »`, JSON.stringify(e && { n: e.lignes.length, replie: e.replie }));
      if (!e) { await ctx.close(); continue; }
      const a = L('vinted:' + A), b = L('vinted:' + B), c = L('vinted:' + C), d = L('vinted:' + D), y = L('ebay:principal'), re = L('vinted:' + E), su = L('vinted:' + F);
      dit(y.cx === 'delie' && y.geste === 'relier-ebay' && y.bouton && y.ton === 'geste', `${nom} : eBay délié ⇒ « À faire » et UN bouton « Relier eBay »`, JSON.stringify(y));
      dit(d.frein === (sc === 'pause' ? 'pause' : 'passu') && /—/.test(d.jauges.heure || '') && /—\s*·\s*\S/.test(d.jauges.heure || '') && !/\b0\/50\b/.test(d.texte), `${nom} : le compte inconnu dit « — » et sa raison (jamais 0/50)`, JSON.stringify(d));
      if (sc === 'tableau' || sc === 'pause') {
        dit(a.cx === 'ici' && /Chrome/.test(a.texte) && Number(a.lu) > 0 && a.vieux === '0', `${nom} : le compte sain est branché ICI (Chrome · Mac), lu il y a quelques minutes`, JSON.stringify(a));
        dit(a.jauges.heure === '12/50' && a.jauges.jour === '40/190' && a.jauges.favoris === '3/15', `${nom} : envois du compte sain : 12/50 actions/h, 40/190 aujourd’hui, 3/15 favoris/h`, JSON.stringify(a.jauges));
        dit(b.vieux === '1' && b.geste === 'ouvrir-vinted' && b.bouton, `${nom} : le compte lu il y a 30 h ⇒ « Ouvrir Vinted »`, JSON.stringify(b));
        dit(c.frein === 'captcha' && c.geste === 'reprendre' && c.bouton, `${nom} : la vérification Vinted ⇒ « Reprendre »`, JSON.stringify(c));
      }
      if (sc === 'tableau' || sc === 'pause') {
        const [fa, fm, fj] = jourParis(Date.now() + 4 * 24 * H).split('-').map(Number); const finMs = Date.UTC(fa, fm - 1, fj, 12);
        dit(re.statut === 'restreint' && Number(re.statutJusqua) === finMs && re.bande === 'restreint' && /Restreint jusqu’au \d/.test(re.texte) && re.geste === 'voir-vinted' && re.bouton, `${nom} : le compte restreint dit « Restreint jusqu’au … » en tête, et « Voir sur Vinted »`, JSON.stringify(re));
        dit(su.statut === 'suspendu' && su.bande === 'suspendu' && su.geste === 'voir-vinted' && su.bouton, `${nom} : le compte suspendu dit « Compte suspendu » en tête, et « Voir sur Vinted »`, JSON.stringify(su));
        dit(d.statut === 'passu' && b.statut === 'passu' && a.statut === 'actif', `${nom} : absent ou sans champ restriction ⇒ « — » (pas su) ; restriction levée ⇒ aucune restriction`, JSON.stringify([d.statut, b.statut, a.statut]));
      }
      if (sc === 'tableau') dit(a.ton === 'ok' && !a.bouton && a.frein === 'aucun' && !e.pause, `${nom} : le compte sain est « OK », sans bouton ; aucune pause`, JSON.stringify({ a, p: e.pause }));
      if (sc === 'pause') {
        const j = Number(e.pause && e.pause.jusqua), att = Date.now() + 12 * MIN;
        dit(!!e.pause && Math.abs(j - att) < 3 * MIN && e.pause.statut === '429' && e.pause.famille === 'favoris' && e.pause.source === 'ici', `${nom} : la pause dit sa reprise (+12 min), son code 429, la demande « favoris »`, JSON.stringify(e.pause));
        dit(!!e.pause && e.pause.req === '' && /—\s*·/.test(e.pause.texte), `${nom} : la requête refusée, pas publiée, s’écrit « — » et sa raison`, e.pause && e.pause.texte);
        dit(a.frein === 'pause' && a.ton === 'attente' && !a.bouton && Math.abs(Number(a.jusqua) - att) < 3 * MIN, `${nom} : le compte en pause attend (aucun bouton), reprise à l’heure posée`, JSON.stringify(a));
      }
      if (sc === 'inconnu') {
        dit([A, B, C, E, F].every((u) => L('vinted:' + u).statut === 'passu'), `${nom} : sans état des comptes publié, chaque compte Vinted dit « — » (pas su), jamais « restreint » ni « actif »`, JSON.stringify(e.lignes.map((l) => [l.cle, l.statut])));
        dit([A, B, C].every((u) => { const l = L('vinted:' + u); return l.frein === 'passu' && /—/.test(l.jauges.heure || '') && /—/.test(l.jauges.favoris || ''); }), `${nom} : sans extension ni compteur, chaque frein et chaque envoi Vinted est « — » (pas su), jamais 0`, JSON.stringify(e.lignes.map((l) => [l.cle, l.frein, l.jauges])));
        dit(!e.pause, `${nom} : aucune pause inventée`, JSON.stringify(e.pause));
      }
      dit(e.deborde <= 0 && !e.carteDeborde && (!mobile || !e.petites.length), `${nom} : aucun débordement (page, cartes), cibles ≥ 44 px`, JSON.stringify([e.deborde, e.carteDeborde, e.petites.slice(0, 4)]));
      dit(!e.couleurs.length, `${nom} : aucune teinte verte, orange ou bleue dans le tableau (logos des sites à part)`, e.couleurs.join(' | '));
      dit(!errs.length, `${nom} : aucune erreur d’app`, errs.join(' | ').slice(0, 200));
      // Un toucher répare : « Ouvrir Vinted » ouvre vinted.fr ; « Relier eBay » mène à l'espace eBay.
      if (!mobile && !sombre) {
        if (sc === 'tableau') {
          await pg.click(`[data-tc-ligne="vinted:${B}"] [data-tc-bouton]`).catch(() => {});
          await attendre(300);
          const ouverts = await pg.evaluate(() => window.__ouverts || []).catch(() => []);
          dit(ouverts.some((u) => /^https:\/\/www\.vinted\.fr/.test(u)), `${nom} : « Ouvrir Vinted » ouvre vinted.fr en un toucher`, JSON.stringify(ouverts));
          await pg.click(`[data-tc-ligne="vinted:${E}"] [data-tc-bouton]`).catch(() => {});
          await attendre(300);
          const o2 = await pg.evaluate(() => window.__ouverts || []).catch(() => []);
          dit(o2.includes(`https://www.vinted.fr/member/${E}`), `${nom} : « Voir sur Vinted » ouvre le profil du compte restreint en un toucher`, JSON.stringify(o2));
        }
        await pg.click('[data-tc-ligne="ebay:principal"] [data-tc-bouton]').catch(() => {});
        const parti = await pg.waitForFunction(() => !document.querySelector('[data-tableau-comptes]') && [...document.querySelectorAll('body *')].some((x) => !/SCRIPT|LINK|META/.test(x.tagName) && !x.hasAttribute('data-fraicheur-unique') && [...x.attributes].some((a) => /ebay/i.test(a.name + '=' + a.value))), null, { timeout: 20000 }).then(() => true).catch(() => false);
        const ou = await pg.evaluate(() => ({ url: location.search, etat: history.state && history.state.vrmTab, tableau: !!document.querySelector('[data-tableau-comptes]'), marques: [...document.querySelectorAll('body *')].filter((x) => !/SCRIPT|LINK|META/.test(x.tagName) && [...x.attributes].some((a) => /ebay/i.test(a.name + '=' + a.value))).map((x) => x.outerHTML.slice(0, 90)).slice(0, 6), ecrans: [...document.querySelectorAll('[data-ecran]')].map((x) => x.getAttribute('data-ecran')).slice(0, 5), titre: (document.querySelector('h1') || {}).innerText })).catch(() => null);
        dit(parti, `${nom} : « Relier eBay » mène à l’espace eBay (où « Reconnecter » se trouve)`, JSON.stringify(ou));
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
