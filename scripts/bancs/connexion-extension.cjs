require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA CONNEXION DE L'EXTENSION, DE BOUT EN BOUT » (21 nov., ext. 5.415.0 ; refait le 31 déc. sur la 5.822.0)
//
//  Julien : « même l'extension, au moment de la connexion, ça doit s'améliorer,
//  ce n'est vraiment pas bien ». Le parcours RÉEL, dans un vrai Chromium, la
//  VRAIE extension chargée (`--load-extension`, service worker MV3, pont,
//  `externally_connectable`), le VRAI build de l'app (`dist/`), servis en LOCAL
//  sous leurs vrais noms par `_e2e-monde.cjs` (DNS redirigé, rien ne sort, jamais
//  la production). Données INVENTÉES (dépôt public).
//
//  ⚠️ 31 déc. (lancement) — LES SURFACES D'AUJOURD'HUI. Ce banc ouvrait `popup.html?mode=onglet` (« Connexion à VRM » du
//  clic droit) : cette entrée est RETIRÉE depuis la 5.460.1, et la page, pas connectée, s'efface au profit du panneau
//  (`versLePanneauOuCharger`) — d'où 18 rouges « undefined » qui ne mesuraient plus rien. Où il se connecte aujourd'hui :
//    · CHROME : l'icône (`surClicIcone`, joué dans le service worker — Playwright ne touche pas la barre de Chrome) ouvre
//      LE PANNEAU sur l'onglet du site, flouté, la feuille de connexion dedans : le cadre de l'extension
//      (`popup.html?mode=carte`, vrm-badge.js en mode cadre) — e-mail + mot de passe, « Me connecter » (le plein), et
//      « Relier par vrm.center » (un lien). Aucun onglet du site ⇒ l'icône ouvre vrm.center (connexion dans l'app).
//    · ORION (iPhone) : l'icône ouvre `popup.html` (pas de menu) : la phrase d'état, UN plein « Se connecter avec VRM »
//      (la liaison par vrm.center, 12 déc. « UNE surface ») et « Me connecter avec mon e-mail » qui déplie le formulaire.
//    · connectée, la même page (`popup.html`) dit l'état, le compte VRM et le compte Vinted (cas 5, 7, 9).
//  Les deux racines d'ombre FERMÉES du panneau sont lues comme ses yeux les voient : la page par le protocole du navigateur
//  (DOM.getDocument pierce, comme e2e-extension.cjs), le cadre de l'extension par `__racines` (seule aide au banc, posée
//  dans les pages chrome-extension:// — comme connexion-icone-panneau.cjs). Le faux Turnstile (`_faux-turnstile.cjs`) rend
//  la vérification anti-robot ; la page de vérification est la VRAIE (dist). Rien d'autre ne change dans l'extension.
//
//  Le contrat (le SENS de la 5.415 gardé : un état DIT, UN plein, les DEUX chemins, une vraie connexion jusqu'à
//  « Connecté », la session expirée DITE, la reconnexion) :
//    1. installation neuve : Chrome (panneau) et Orion (fenêtre) — l'état dit, UN plein, les deux chemins, deux champs ;
//    2. Chrome : e-mail + mot de passe DANS le panneau ⇒ reliée, VRM jamais ouvert, la page pas rechargée, « Connecté » ;
//    3. Chrome : « Relier par vrm.center », VRM PAS connecté : VRM s'ouvre, une connexion dans VRM, reliée, retour vinted.fr ;
//    4. Chrome : « Relier par vrm.center », VRM déjà connecté : reliée sans rien taper, une seule session fabriquée ;
//    5. session MORTE : le panneau ET la fenêtre DISENT « expirée » ; le mot de passe la répare ; la liaison aussi ;
//    6. renouvellement en PANNE (503) : un état final, l'heure du prochain essai, « Réessayer » ⇒ connecté ;
//    7. « Se déconnecter », VRM ouvert : ça TIENT ; puis l'icône ⇒ « pas connectée » et « Relier par vrm.center » relie ;
//    8. deux comptes VRM : la fenêtre nomme le compte en service ;
//    9. Orion simulé (pas de canal adressé : la session passe par le pont) ; retour sur vinted.fr ;
//   10. mise à jour de version (dossier remplacé + rechargement) : toujours connecté ;
//   11. worker MV3 tué au milieu de la liaison : elle aboutit ; une attente sans suite est bornée et dite ;
//   12. Orion : e-mail + mot de passe DANS la fenêtre ⇒ « Connecté · compte · Vinted : login », VRM jamais ouvert ;
//   13. Chrome, aucun onglet du site : l'icône ouvre vrm.center ; s'y connecter relie l'extension.
//
//  Usage : npm run build && node scripts/bancs/connexion-extension.cjs [--seul 1,2]
//    `BANC_DIST` / `BANC_EXT` : un autre build / une autre extension (preuve §6.1 sur
//    origin/main) ; `BANC_CAPTURE=<dossier>` : captures ; `BANC_MESURES=<fichier>` : nombres.
//  Port : 4797 (`BANC_PORT`).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const { servirVerif } = require('./_faux-turnstile.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4797;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SEULS = arg('--seul') ? arg('--seul').split(',') : null;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-connexion-ext-'));

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const MESURES = {};
const mesure = (cle, v) => { MESURES[cle] = v; console.log(`     · ${cle} = ${typeof v === 'object' ? JSON.stringify(v) : v}`); };

const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const U2 = { id: 'bbbbbbbb-0000-4000-8000-000000000002', email: 'second@exemple.test', mdp: 'autre-mot-de-passe' };
const COMPTES = () => ({ 111: { login: 'vendeur_a', annonces: [{ id: 91010001, titre: 'Nike Cortez blanche', prix: 60 }], ventes: [] } });
const URL_VINTED = 'https://www.vinted.fr/banc/connexion?uid=111';

const extId = (dir) => crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
async function lancer(udd, ext) {
  const args = ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader',
    '--enable-unsafe-extension-debugging', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`];
  const ctx = await pw.chromium.launchPersistentContext(udd, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1280, height: 860 }, args });
  // Le faux Turnstile (challenges.cloudflare.com n'est pas servi par le monde) : la VRAIE page de vérification de vrm.center
  // (dist) le charge et rend un jeton — comme panneau-connexion.cjs et connexion-icone-panneau.cjs.
  await ctx.route(/^https:\/\/challenges\.cloudflare\.com\//, (r) => { if (!servirVerif(r)) r.fulfill({ status: 404, body: '' }); });
  // Seule aide au banc : dans les pages de l'EXTENSION (le cadre de connexion du panneau, la fenêtre), les racines d'ombre
  // fermées sont rendues lisibles (`__racines`). Rien d'autre ne change.
  await ctx.addInitScript(() => {
    if (location.protocol !== 'chrome-extension:') return;
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { const r = orig.call(this, o); try { (window.__racines = window.__racines || []).push(r); } catch (_) {} return r; };
  });
  // (1er janv. 2027) BANC_EXT = le paquet du Chrome Web Store : rien n'y est lu de Vinted avant SON « Oui » (jugé par ext-nouvel-utilisateur
  // --seul=accord). Ce banc juge la CONNEXION : le vendeur y a déjà répondu oui pour ce compte.
  if (/^const PAQUET_BOUTIQUE = true;/m.test(fs.readFileSync(path.join(ext, 'background.js'), 'utf8'))) {
    const s = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 20000 }).catch(() => null);
    if (s) await s.evaluate(async (u) => chrome.storage.local.set({ vrmChoixComptes: { 111: { par: { [u]: { choix: 'oui', at: Date.now() } } } } }), U.id).catch(() => {});
  }
  return ctx;
}
async function sw(ctx, id, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${id}/`)).reverse()) {
      const pret = await Promise.race([s.evaluate(() => typeof chrome !== 'undefined' && !!chrome.storage && typeof authToken === 'function').catch(() => false), attendre(1500).then(() => false)]);
      if (pret) return s;
    }
    await attendre(200);
  }
  return null;
}
const dansSW = async (ctx, id, fn, a) => { const s = await sw(ctx, id, 10000); if (!s) return { erreur: 'pas de service worker' }; return Promise.race([s.evaluate(fn, a).catch((e) => ({ erreur: String(e.message || e).slice(0, 200) })), attendre(20000).then(() => ({ erreur: 'service worker muet 20 s' }))]); };
const attendreQue = async (fn, ms, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn().catch(() => null); if (v) return { v, ms: Date.now() - t0 }; await attendre(pas); } return { v: null, ms: Date.now() - t0 }; };
const capture = async (pg, nom) => { if (!CAPT || !pg || pg.isClosed()) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }).catch(() => {}); };
const sessionExt = (ctx, id) => dansSW(ctx, id, async () => { const s = (await chrome.storage.local.get('vrmSession')).vrmSession; return s ? { user_id: s.user_id || '', email: s.email || '', mort: !!s.mort, refresh: String(s.refresh_token || '').slice(0, 24) } : null; });
const connecteeA = (ctx, id, uid, ms = 25000) => attendreQue(async () => { const s = await sessionExt(ctx, id); return s && !s.mort && s.user_id === uid ? s : null; }, ms);
const tuerSession = (ctx, id, u) => dansSW(ctx, id, async (u) => { await saveSession({ access_token: 'x.e30.x', refresh_token: 'r-mort', expires_at: Date.now() - 1000, user_id: u.id, email: u.email, mort: true, mortAt: Date.now(), mortRaison: 'refresh_token_already_used' }); }, u);

// La session de l'app (posée une fois, base cloisonnée) — comme e2e-extension.cjs.
async function poserSessionApp(ctx, s, uid) {
  await ctx.addInitScript(({ s, uid }) => {
    if (location.origin !== 'https://vrm.center') return;
    try {
      localStorage.setItem('schema_cloisonne', '1');
      if (uid) localStorage.setItem('vrm_ext_separee_' + uid, '1');
      if (s && !localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); }
    } catch (_) {}
  }, { s, uid });
}
const sessionAppDe = (M, u) => { const s = M.ouvrir(M.USERS.get(u.email)); return { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }; };

// ── LA FENÊTRE (`popup.html` : Orion, et l'état une fois connectée) : lue sur le DOM (jamais un libellé exact) ──
const lirePopup = (pg) => borne(lirePopup0(pg)).then((x) => x || { ferme: true, erreur: 'pas de réponse en 8 s' });
const lirePopup0 = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]') && !e.closest('details:not([open]) > :not(summary)'); };
  const auth = document.getElementById('auth') || document.body;
  const boutons = [...auth.querySelectorAll('button, a[role=button], summary')].filter(vis);
  const champs = [...auth.querySelectorAll('input:not([type=hidden]), textarea')].filter(vis);
  const pleins = [...document.querySelectorAll('button.plein, a.plein')].filter(vis);
  const phrase = document.querySelector('[data-etat-phrase]');
  const resume = document.querySelector('details.cx-autre > summary');
  return {
    etat: document.body.getAttribute('data-connexion'),
    phrase: phrase && vis(phrase) ? phrase.textContent.replace(/\s+/g, ' ').trim() : null,
    etat3: phrase ? phrase.getAttribute('data-cx-etat3') : null,
    boutons: boutons.length, champs: champs.length, pleins: pleins.length,
    pleinTexte: pleins[0] ? pleins[0].textContent.replace(/\s+/g, ' ').trim() : '',
    // Les deux chemins (21 nov., « on peut faire les deux » ; 12 déc., « UNE surface ») : la liaison par vrm.center (le plein
    // « Se connecter avec VRM », `data-se-connecter`) et le formulaire e-mail + mot de passe ICI, à un toucher (`details`).
    chemin2: (() => { const b = document.querySelector('[data-se-connecter]'); return !!(b && vis(b)); })(),
    chemin1Offert: !!((resume && vis(resume)) || (document.querySelector('#mail') && vis(document.querySelector('#mail')))),
    chemin1: !!(document.querySelector('#mail') && vis(document.querySelector('#mail')) && document.querySelector('#pw') && vis(document.querySelector('#pw')) && document.querySelector('[data-me-connecter]') && vis(document.querySelector('[data-me-connecter]'))),
    vrm: (document.querySelector('[data-compte-vrm]') || {}).textContent || '',
    vinted: (document.querySelector('[data-compte-vinted]') || {}).textContent || '',
    texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 600),
    url: location.href,
  };
}).catch((e) => ({ ferme: true, erreur: String(e.message || e).slice(0, 80) }));
// Comme sur Orion : la fenêtre est posée SUR l'onglet du site ; le banc nomme l'onglet vinted.fr ouvert (`depuis`).
async function ouvrirPopup(ctx, id) {
  const vt = await dansSW(ctx, id, async () => { const t = await chrome.tabs.query({ url: 'https://www.vinted.fr/*' }); return t[0] ? t[0].id : null; });
  const pg = await ctx.newPage();
  await pg.setViewportSize({ width: 380, height: 760 });
  await pg.goto(`chrome-extension://${id}/popup.html${Number.isInteger(vt) ? '?depuis=' + vt : ''}`).catch(() => {});
  // La fenêtre a lu l'état du service worker (plus « decide ») : jamais un délai fixe seul (machine chargée).
  await attendreQue(async () => { const e = await lirePopup(pg); return e && e.etat && e.etat !== 'decide' ? true : null; }, 10000, 200);
  await attendre(600);
  return pg;
}
// « Me connecter avec mon e-mail » : il touche le lien (le formulaire se déplie), comme Julien.
async function deplierFormulaire(pg) {
  const s = pg.locator('details.cx-autre > summary').first();
  if (await s.count().catch(() => 0) && !(await pg.evaluate(() => { const d = document.querySelector('details.cx-autre'); return !!(d && d.open); }).catch(() => true))) await s.click().catch(() => {});
  await attendre(400);
}
async function toucherSeConnecter(pg) {
  const b = pg.locator('[data-se-connecter]').first();
  if (await b.count().catch(() => 0) && await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); return true; }
  return false;
}
async function toucherSeDeconnecter(pg) {
  const b = pg.locator('[data-se-deconnecter]').first();
  if (await b.count().catch(() => 0) && await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); return true; }
  return false;
}

// ── LE PANNEAU (Chrome) : l'icône, puis la feuille de connexion ──────────────────────────────────────────────
// L'icône de la barre : `surClicIcone(tab)` dans le service worker, avec l'onglet sous l'icône (vinted.fr, ou un autre).
const icone = (ctx, id, motif = 'https://www.vinted.fr/*') => dansSW(ctx, id, async (motif) => {
  const t = motif ? (await chrome.tabs.query({ url: motif }))[0] : (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
  if (!t) return { erreur: 'aucun onglet' };
  await surClicIcone(t);
  return { tab: t.id };
}, motif);
// La racine FERMÉE du panneau dans la page du site : par le protocole du navigateur (comme e2e-extension.cjs `panneau`).
// Toute lecture est BORNÉE (8 s) : un navigateur tué en route (machine chargée) rend `null`, jamais une attente sans fin.
const borne = (p, ms = 8000) => Promise.race([p, attendre(ms).then(() => null)]);
const panneau = (pg, fn, a) => borne(panneau0(pg, fn, a));
async function panneau0(pg, fn, a) {
  try {
    const cdp = pg.__cdp || (pg.__cdp = await pg.context().newCDPSession(pg));
    const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
    const trouver = (n) => {
      if (!n) return null;
      const at = n.attributes || []; const i = at.indexOf('id');
      if (i >= 0 && i % 2 === 0 && at[i + 1] === 'vrm-badge' && n.shadowRoots && n.shadowRoots[0]) return n.shadowRoots[0];
      for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) { const r = trouver(c); if (r) return r; }
      return null;
    };
    const sr = trouver(root); if (!sr) return null;
    const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: sr.backendNodeId });
    const r = await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: `function (a) { return (${fn.toString()})(this, a); }`, arguments: [{ value: a === undefined ? null : a }], returnByValue: true, awaitPromise: true });
    return r && r.result ? r.result.value : null;
  } catch (e) { return null; }
}
const lirePanneau = (pg) => panneau(pg, (R) => {
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const carte = R.querySelector('.carte'), contenu = R.querySelector('.carte > .contenu'), cx = R.querySelector('.carte > .connexion');
  const ligne = cx && cx.querySelector('[data-cx-ligne]');
  const fr = cx && cx.querySelector('iframe[data-cadre-connexion]');
  return {
    ouvert: !!(carte && carte.classList.contains('on')), grand: !!(carte && carte.hasAttribute('data-grand')), horsLigne: !!(carte && carte.hasAttribute('data-hors-ligne')),
    flou: contenu ? getComputedStyle(contenu).filter : '', inert: !!(contenu && contenu.inert),
    feuille: vis(cx) && !(cx && cx.hidden), tete: !!(cx && cx.querySelector('[data-cx-tete]')),
    ligne: ligne && vis(ligne) ? ligne.textContent.replace(/\s+/g, ' ').trim() : null,
    ligneEtat: ligne && vis(ligne) ? ligne.getAttribute('data-cx-ligne') : null,
    cadre: cx ? cx.getAttribute('data-cadre') || '' : '', cadreVisible: !!(fr && getComputedStyle(fr).visibility === 'visible' && fr.getBoundingClientRect().height > 100),
    question: !!R.querySelector('.question.on'),
    texte: carte ? carte.innerText.replace(/\s+/g, ' ').slice(0, 900) : '',
  };
});
// Il répond aux questions posées une fois (le compte à capter, le partage de la session Vinted) : « Oui » / « Autoriser ».
const repondreQuestions = (pg) => panneau(pg, (R) => { const b = R.querySelector('.question.on [data-choix="oui"], .question.on [data-jetons="oui"]'); if (b && !b.disabled) { b.click(); return true; } return false; });
const cadreDe = (pg, id) => pg.frames().find((f) => f.url().startsWith(`chrome-extension://${id}/popup.html?mode=carte`)) || null;
// Le cadre de l'extension : la racine qui porte le formulaire (`__racines`, posé par `lancer`).
const dansCadre = (fr, fn, a) => borne(fr.evaluate(([src, a]) => { const R = (window.__racines || []).find((x) => x.querySelector('form[data-connexion-carte]')); if (!R) return null; return (0, eval)('(' + src + ')')(R, a); }, [fn.toString(), a === undefined ? null : a]).catch(() => null));
const lireCadre = (fr) => dansCadre(fr, (R) => {
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]'));
  const q = (s) => R.querySelector(s);
  const f = q('form[data-connexion-carte]');
  const boutons = [...R.querySelectorAll('button, a')].filter(vis);
  const pleins = boutons.filter((b) => b.matches('button.b:not(.sec)'));
  const relier = q('[data-cx-relier]');
  const champs = [...R.querySelectorAll('input:not([type=hidden])')].filter(vis);
  const err = q('#vrm-cx-err');
  const v = q('[data-verif]');
  return { mode: f ? f.getAttribute('data-mode') : '', mail: vis(q('#vrm-cx-mail')), mdp: vis(q('#vrm-cx-mdp')), mailValeur: q('#vrm-cx-mail') ? q('#vrm-cx-mail').value : '',
    pleins: pleins.length, pleinTexte: pleins[0] ? pleins[0].textContent.trim() : '', meConnecter: vis(q('[data-me-connecter]')),
    relier: !!(relier && vis(relier)), relierPlein: !!(relier && relier.matches('.b:not(.sec)')),
    champs: champs.length, boutons: boutons.length, verif: v ? v.getAttribute('data-verif-etat-v') : null,
    err: err && !err.hidden ? err.textContent.trim() : '', texte: R.textContent.replace(/\s+/g, ' ').slice(0, 400) };
});
// L'icône ⇒ la feuille de connexion du panneau, prête (cadre de l'extension visible, vérification rendue).
async function ouvrirFeuille(ctx, id, vt) {
  await vt.bringToFront().catch(() => {});
  const r = await icone(ctx, id);
  const fr = (await attendreQue(async () => { const f = cadreDe(vt, id); if (!f) return null; const c = await lireCadre(f); return c && c.mode ? f : null; }, 12000)).v;
  if (fr) await attendreQue(async () => { const c = await lireCadre(fr); return c && c.verif === 'pret' ? true : null; }, 6000);
  await attendre(300);
  return { r, fr, l: await lirePanneau(vt), c: fr ? await lireCadre(fr) : null };
}
async function taperEtEnvoyer(fr, u) {
  await dansCadre(fr, (R, u) => {
    const poser = (s, v) => { const el = R.querySelector(s); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    poser('#vrm-cx-mail', u.email); poser('#vrm-cx-mdp', u.mdp);
    R.querySelector('[data-me-connecter]').click();
    return true;
  }, { email: u.email, mdp: u.mdp });
}
// « Connecté » dans le panneau : l'icône rouvre le panneau, SANS feuille de connexion, ni flou ni `inert` (le compte VRM en
// service est nommé par la fenêtre, jugée à côté ; le panneau, lui, montre le compte du site — `vendeur_a`).
async function panneauConnecte(ctx, id, vt, u) {
  return attendreQue(async () => {
    await repondreQuestions(vt);
    let l = await lirePanneau(vt);
    if (!l || !l.ouvert) { await icone(ctx, id); await attendre(1200); await repondreQuestions(vt); l = await lirePanneau(vt); }
    void u;
    return l && l.ouvert && !l.horsLigne && !l.feuille && !l.inert && !/blur\(/.test(l.flou) && /vendeur_a/.test(l.texte) ? l : null;
  }, 20000, 800);
}

const ongletActif = async (ctx, id) => dansSW(ctx, id, async () => { const t = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); return (t[0] && t[0].url) || ''; });
const pageVRM = async (ctx, ms = 15000) => (await attendreQue(async () => ctx.pages().find((x) => /^https:\/\/vrm\.center\//.test(x.url()) && !x.isClosed()), ms, 200)).v;
async function seConnecterDansVRM(vrm, u) {
  await vrm.waitForSelector('input[type="password"]', { timeout: 30000 }).catch(() => {});
  await vrm.fill('input[type="email"]', u.email).catch(() => {});
  await vrm.fill('input[type="password"]', u.mdp).catch(() => {});
  await vrm.press('input[type="password"]', 'Enter').catch(() => {});
}
async function tuerSW(ctx, id) {
  const pg = await ctx.newPage();
  await pg.goto(`chrome-extension://${id}/icon-16.png`).catch(() => {});
  const cdp = await ctx.newCDPSession(pg);
  const vers = [];
  cdp.on('ServiceWorker.workerVersionUpdated', (e) => { for (const v of e.versions) vers.push(v); });
  await cdp.send('ServiceWorker.enable');
  await attendre(600);
  const v = vers.filter((x) => x.scriptURL.includes(id) && x.runningStatus === 'running').pop();
  if (v) await cdp.send('ServiceWorker.stopWorker', { versionId: v.versionId }).catch(() => {});
  const arrete = await attendreQue(async () => vers.some((x) => v && x.versionId === v.versionId && x.runningStatus === 'stopped'), 5000, 100);
  await pg.close().catch(() => {});
  return !!(v && arrete.v);
}
const preparerExt = (nom, { sansCanal, version } = {}) => {
  const d = path.join(TMP, nom);
  fs.cpSync(EXT0, d, { recursive: true });
  const mf = path.join(d, 'manifest.json');
  const j = JSON.parse(fs.readFileSync(mf, 'utf8'));
  if (sansCanal) { delete j.externally_connectable; j.permissions = j.permissions.filter((p) => p !== 'contextMenus'); }
  if (version) {
    j.version = version;
    const b = path.join(d, 'background.js');
    fs.writeFileSync(b, fs.readFileSync(b, 'utf8').replace(/const CODE_VERSION = '[\d.]+';/, `const CODE_VERSION = '${version}';`));
  }
  fs.writeFileSync(mf, JSON.stringify(j, null, 2));
  return d;
};
async function ouvrirVinted(ctx) { const vt = await ctx.newPage(); await vt.goto(URL_VINTED).catch(() => {}); await attendre(2000); return vt; }

const veut = (n) => !SEULS || SEULS.includes(String(n));
async function cas(n, titre, fn) {
  if (!veut(n)) return;
  console.log(`\n── ${n}. ${titre}`);
  const journal = [];
  const M = monde({ tls: TLS, port: PORT, dist: DIST, comptes: COMPTES(), journal });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  M.USERS.set(U2.email, { id: U2.id, email: U2.email, mdp: U2.mdp });
  try { await M.ecouter(); } catch (e) { dit(false, `${n} : le port ${PORT} est libre`, e.code); return; }
  const ctxs = [];
  const ouvrir = async (ext, nom) => { const c = await lancer(path.join(TMP, 'profil-' + n + '-' + (nom || '') + Date.now()), ext); ctxs.push(c); return c; };
  try { await fn(M, ouvrir); }
  catch (e) { dit(false, `${n} : le cas a tourné jusqu'au bout`, String(e && e.stack || e).slice(0, 300)); }
  finally { for (const c of ctxs) await c.close().catch(() => {}); await M.fermer(); }
}

let TLS = null;
(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  TLS = certificat(TMP);
  const EXT = preparerExt('ext');
  const ID = extId(EXT);
  const VERSION = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version;
  console.log(`extension ${VERSION} (${ID.slice(0, 8)}…) · app ${DIST}`);

  // ══ 1. INSTALLATION NEUVE ════════════════════════════════════════════════
  await cas(1, 'installation neuve : ce que montrent le panneau (Chrome) et la fenêtre (Orion)', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    const w = await sw(ctx, ID);
    dit(!!w, '1 : le service worker de la vraie extension démarre');
    const vt = await ouvrirVinted(ctx);
    mesure('1_onglets_ouverts_a_l_installation', ctx.pages().filter((p) => !/^about:blank/.test(p.url()) && p !== vt).length);
    // Chrome : l'icône ⇒ le panneau flouté, la feuille de connexion dedans.
    const { r, fr, l, c } = await ouvrirFeuille(ctx, ID, vt);
    await capture(vt, '1-installation-chrome-panneau');
    mesure('1_panneau', { r, ouvert: l && l.ouvert, horsLigne: l && l.horsLigne, cadre: l && l.cadre, ligne: l && l.ligne, pleins: c && c.pleins, plein: c && c.pleinTexte, champs: c && c.champs, boutons: c && c.boutons });
    dit(!!l && l.ouvert && l.grand && l.horsLigne && /blur\(/.test(l.flou) && l.feuille && l.cadre === 'pret' && l.cadreVisible, '1 (chrome) : l’icône ouvre le panneau flouté et la feuille de connexion (cadre de l’extension) dedans', JSON.stringify(l && { o: l.ouvert, g: l.grand, h: l.horsLigne, f: l.flou, fe: l.feuille, c: l.cadre }));
    dit(!!l && l.horsLigne && l.tete && !!l.ligne && !/expir/i.test(l.ligne), '1 (chrome) : l’état est DIT : « Connecte VRM » et une ligne visible dessous (pas « expirée »)', JSON.stringify(l && { t: l.tete, ligne: l.ligne, e: l.ligneEtat }));
    dit(!!c && c.pleins === 1 && c.meConnecter, '1 (chrome) : UN seul bouton plein, « Me connecter »', JSON.stringify(c && { n: c.pleins, t: c.pleinTexte }));
    dit(!!c && c.mail && c.mdp && c.meConnecter && c.relier && !c.relierPlein, '1 (chrome) : les DEUX chemins visibles d’emblée (e-mail + mot de passe ici, « Relier par vrm.center »)', JSON.stringify(c && { m: c.mail, p: c.mdp, r: c.relier }));
    dit(!!c && c.champs === 2, '1 (chrome) : deux champs (e-mail, mot de passe VRM)', JSON.stringify(c && { champs: c.champs, boutons: c.boutons }));
    void fr;
    // Orion : la fenêtre.
    const pop = await ouvrirPopup(ctx, ID);
    const e = await lirePopup(pop);
    await capture(pop, '1-installation-orion');
    await deplierFormulaire(pop);
    const e2 = await lirePopup(pop);
    await capture(pop, '1-installation-orion-email');
    mesure('1_fenetre_orion', { etat: e.etat, boutons: e.boutons, pleins: e.pleins, plein: e.pleinTexte, champsDeplie: e2.champs, boutonsDeplie: e2.boutons });
    dit(e.etat === 'deconnecte' && e.etat3 === 'pas-connecte', '1 (orion) : l’état est DIT (« pas connecté »), porté par la fenêtre', `${e.etat} · ${e.etat3}`);
    dit(!!e.phrase, '1 (orion) : UNE phrase d’état visible', e.texte);
    dit(e.pleins === 1 && /connecter/i.test(e.pleinTexte), '1 (orion) : UN seul bouton plein, « Se connecter avec VRM »', `${e.pleins} plein(s) : ${e.pleinTexte}`);
    dit(e.chemin2 && e.chemin1Offert && e2.chemin1 && e2.chemin2, '1 (orion) : les DEUX chemins sur le premier écran (le plein vrm.center, l’e-mail à un toucher)', JSON.stringify({ c2: e.chemin2, offert: e.chemin1Offert, deplie: e2.chemin1 }));
    dit(e2.champs === 2 && e2.pleins === 1 && e2.boutons <= 5, '1 (orion) : déplié : deux champs (e-mail, mot de passe VRM), toujours UN plein, au plus 5 choix', `${e2.champs} champ(s), ${e2.pleins} plein(s), ${e2.boutons} choix`);
  });

  // ══ 2. CHROME : E-MAIL + MOT DE PASSE DANS LE PANNEAU ══════════════════════
  await cas(2, 'Chrome : e-mail + mot de passe VRM DANS le panneau, jusqu’à « Connecté »', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    if (!(await sw(ctx, ID))) { dit(false, '2 : le service worker démarre'); return; }
    const vt = await ouvrirVinted(ctx);
    let charges = 0; vt.on('framenavigated', (f) => { if (f === vt.mainFrame()) charges++; });
    const { fr } = await ouvrirFeuille(ctx, ID, vt);
    dit(!!fr, '2 : la feuille de connexion du panneau est là');
    if (!fr) return;
    // un mauvais mot de passe d'abord : dit, rien rangé
    await taperEtEnvoyer(fr, { email: U.email, mdp: 'pas-le-bon' });
    const mauvais = await attendreQue(async () => { const c = await lireCadre(fr); return c && c.err ? c : null; }, 8000);
    await capture(vt, '2-chrome-mauvais-mot-de-passe');
    dit(!!mauvais.v && !(await sessionExt(ctx, ID)), '2 : un mauvais mot de passe est DIT dans la feuille ; rien rangé', JSON.stringify(mauvais.v && mauvais.v.err));
    await attendreQue(async () => { const c = await lireCadre(fr); return c && c.verif === 'pret' ? true : null; }, 6000);
    const t0 = Date.now();
    await taperEtEnvoyer(fr, U);
    const r = await connecteeA(ctx, ID, U.id);
    mesure('2_ms_mot_de_passe_a_la_session', r.v ? Date.now() - t0 : null);
    dit(!!r.v, '2 : « Me connecter » relie l’extension au compte VRM', `${r.ms} ms`);
    await attendre(1200);
    const l1 = await lirePanneau(vt);
    await capture(vt, '2-chrome-juste-connecte');
    dit(!!l1 && !l1.horsLigne && !l1.feuille && !/blur\(/.test(l1.flou), '2 : la feuille s’en va, le panneau n’est plus flouté (sur place)', JSON.stringify(l1 && { h: l1.horsLigne, f: l1.feuille, flou: l1.flou }));
    dit(charges === 0 && vt.url().startsWith('https://www.vinted.fr/') && !ctx.pages().some((x) => /^https:\/\/vrm\.center\//.test(x.url())), '2 : la page n’est pas rechargée, aucun onglet VRM ouvert', JSON.stringify({ charges, pages: ctx.pages().map((x) => x.url().slice(0, 50)) }));
    const c = await panneauConnecte(ctx, ID, vt, U);
    await capture(vt, '2-chrome-connecte');
    mesure('2_panneau_connecte', c.v ? c.v.texte.slice(0, 160) : null);
    dit(!!c.v, '2 : le panneau est « connecté » : l’icône le rouvre sans feuille ni flou, sur le compte vendeur_a', JSON.stringify(c.v || await lirePanneau(vt)).slice(0, 300));
    const pop = await ouvrirPopup(ctx, ID);
    const x = (await attendreQue(async () => { const e = await lirePopup(pop); return e.etat === 'connecte' && /vendeur_a/.test(e.vinted) ? e : null; }, 12000)).v || await lirePopup(pop);
    await capture(pop, '2-fenetre-connectee');
    dit(x.etat === 'connecte' && x.vrm.includes(U.email) && /vendeur_a/.test(x.vinted), `2 : la fenêtre dit « Connecté à VRM · ${U.email} · Vinted : vendeur_a »`, x.texte);
    dit(!JSON.stringify(await dansSW(ctx, ID, async () => chrome.storage.local.get(null))).includes(U.mdp), '2 : le mot de passe n’est rangé nulle part');
  });

  // ══ 3. CHROME : « RELIER PAR VRM.CENTER », VRM PAS CONNECTÉ ════════════════
  await cas(3, 'Chrome : « Relier par vrm.center », VRM pas connecté', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, null, U.id);
    if (!(await sw(ctx, ID))) { dit(false, '3 : le service worker démarre'); return; }
    const vt = await ouvrirVinted(ctx);
    const { fr } = await ouvrirFeuille(ctx, ID, vt);
    if (!fr) { dit(false, '3 : la feuille de connexion du panneau est là'); return; }
    const t0 = Date.now();
    await dansCadre(fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const vrm = await pageVRM(ctx);
    dit(!!vrm, '3 : un toucher OUVRE VRM', vrm ? vrm.url() : 'aucun onglet vrm.center');
    if (!vrm) return;
    await capture(vrm, '3-vrm-connexion');
    await seConnecterDansVRM(vrm, U);
    const r = await connecteeA(ctx, ID, U.id);
    mesure('3_ms_du_toucher_a_la_session', r.v ? Date.now() - t0 : null);
    dit(!!r.v, '3 : l’extension est reliée au compte VRM (une connexion dans VRM suffit)', JSON.stringify(r.v));
    const retour = await attendreQue(async () => /vinted\.fr/.test(await ongletActif(ctx, ID)) ? true : null, 8000);
    dit(!!retour.v, '3 : on REVIENT sur l’onglet vinted.fr d’où l’on est parti', await ongletActif(ctx, ID));
    const c = await panneauConnecte(ctx, ID, vt, U);
    await capture(vt, '3-retour-vinted-connecte');
    dit(!!c.v, '3 : le panneau est « connecté » : sans feuille ni flou, sur le compte vendeur_a', JSON.stringify(c.v || await lirePanneau(vt)).slice(0, 300));
  });

  // ══ 4. CHROME : « RELIER PAR VRM.CENTER », VRM DÉJÀ CONNECTÉ ═══════════════
  await cas(4, 'Chrome : « Relier par vrm.center », VRM déjà connecté dans ce navigateur', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, sessionAppDe(M, U), U.id);
    if (!(await sw(ctx, ID))) { dit(false, '4 : le service worker démarre'); return; }
    const vt = await ouvrirVinted(ctx);
    const { fr } = await ouvrirFeuille(ctx, ID, vt);
    if (!fr) { dit(false, '4 : la feuille de connexion du panneau est là'); return; }
    const t0 = Date.now();
    await dansCadre(fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const r = await connecteeA(ctx, ID, U.id);
    mesure('4_ms_du_toucher_a_la_session', r.v ? Date.now() - t0 : null);
    dit(!!r.v && Date.now() - t0 < 15000, '4 : un toucher, rien à taper : reliée en quelques secondes', `${Date.now() - t0} ms`);
    dit((M.st.sessionsExtension || 0) === 1, '4 : une seule session fabriquée pour elle', String(M.st.sessionsExtension));
  });

  // ══ 5. SESSION MORTE ═════════════════════════════════════════════════════
  await cas(5, 'session expirée (morte) : dite, puis réparée (mot de passe ; liaison)', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, sessionAppDe(M, U), U.id);
    if (!(await sw(ctx, ID))) { dit(false, '5 : le service worker démarre'); return; }
    await tuerSession(ctx, ID, U);
    const vt = await ouvrirVinted(ctx);
    const { fr, l, c } = await ouvrirFeuille(ctx, ID, vt);
    await capture(vt, '5-chrome-session-expiree');
    mesure('5_panneau', { ligne: l && l.ligne, mail: c && c.mailValeur });
    dit(!!l && l.feuille && /expir|caduc|scadut|abgelaufen/i.test(l.ligne || ''), '5 (chrome) : la feuille du panneau DIT que la session a expiré', JSON.stringify(l && { ligne: l.ligne, feuille: l.feuille }));
    dit(!!c && c.pleins === 1 && c.mail && c.mdp && c.relier, '5 (chrome) : UN plein, et les deux chemins pour se reconnecter', JSON.stringify(c && { n: c.pleins, m: c.mail, p: c.mdp, r: c.relier }));
    const pop = await ouvrirPopup(ctx, ID);
    const e = await lirePopup(pop);
    await capture(pop, '5-orion-session-expiree');
    dit(e.etat === 'expiree' && e.etat3 === 'expiree' && !!e.phrase, '5 (orion) : la fenêtre dit que la session a expiré (une phrase)', e.texte || JSON.stringify(e));
    dit(e.pleins === 1 && e.chemin2 && e.chemin1Offert, '5 (orion) : UN plein, et les deux chemins pour se reconnecter', JSON.stringify({ n: e.pleins, c2: e.chemin2, c1: e.chemin1Offert }));
    await pop.close().catch(() => {});
    if (fr) {
      await taperEtEnvoyer(fr, U);
      const r = await connecteeA(ctx, ID, U.id);
      mesure('5_ms_reparee_mot_de_passe', r.v ? r.ms : null);
      dit(!!r.v, '5 (chrome) : le mot de passe dans la feuille la répare', `${r.ms} ms`);
    } else dit(false, '5 (chrome) : le mot de passe dans la feuille la répare', 'pas de feuille');
    // Puis la liaison : morte à nouveau, « Relier par vrm.center » (VRM connecté) la répare en un toucher.
    await tuerSession(ctx, ID, U);
    const f2 = await ouvrirFeuille(ctx, ID, vt);
    if (f2.fr) await dansCadre(f2.fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const r2 = await connecteeA(ctx, ID, U.id);
    mesure('5_ms_reparee_liaison', r2.v ? r2.ms : null);
    dit(!!r2.v, '5 (chrome) : « Relier par vrm.center » la répare en un toucher (VRM connecté)', `${r2.ms} ms`);
  });

  // ══ 6. RENOUVELLEMENT EN PANNE ════════════════════════════════════════════
  await cas(6, 'renouvellement en panne (GoTrue 503)', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    if (!(await sw(ctx, ID))) { dit(false, '6 : le service worker démarre'); return; }
    const s = M.ouvrir(M.USERS.get(U.email));
    await dansSW(ctx, ID, async (a) => { await saveSession({ access_token: a.at, refresh_token: a.rt, expires_at: Date.now() - 5000, user_id: a.id, email: a.email, depuis: Date.now() - 86400e3 }); }, { at: s.access_token, rt: s.refresh_token, id: U.id, email: U.email });
    M.st.panneRenouv = 1000;
    const pop = await ouvrirPopup(ctx, ID);
    const etats = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 16000) { const e = await lirePopup(pop); etats.push({ t: Date.now() - t0, etat: e.etat || (e.ferme ? 'fermee' : (/renouvelle|un instant/i.test(e.texte) ? 'en-cours(texte)' : 'autre')) }); await attendre(1000); }
    const e = await lirePopup(pop);
    await capture(pop, '6-renouvellement-panne');
    const enCours = etats.filter((x) => /renouvellement|en-cours/.test(String(x.etat)));
    mesure('6_secondes_affichees_en_cours', Math.round((enCours.length ? enCours[enCours.length - 1].t : 0) / 1000));
    mesure('6_etat_final', { etat: e.etat, phrase: e.phrase, boutons: e.boutons });
    dit(!/un instant/i.test(e.texte) && e.etat === 'pause', '6 : au bout de 16 s, plus de « un instant » : un état final « VRM ne répond pas »', e.texte);
    dit(/\d{1,2}[:h]\d{2}/.test(e.phrase || ''), '6 : la phrase donne l’heure du prochain essai', e.phrase);
    dit(await pop.locator('[data-reessayer]').count() === 1, '6 : « Réessayer » est proposé');
    M.st.panneRenouv = 0;
    await pop.locator('[data-reessayer]').click().catch(() => {});
    const ok6 = await attendreQue(async () => { const x = await lirePopup(pop); return x.etat === 'connecte' ? x : null; }, 10000);
    mesure('6_ms_apres_reessayer', ok6.v ? ok6.ms : null);
    dit(!!ok6.v, '6 : réseau revenu + « Réessayer » ⇒ connecté, sans rien retaper', `${ok6.ms} ms`);
  });

  // ══ 7. SE DÉCONNECTER, VRM OUVERT ═════════════════════════════════════════
  await cas(7, '« Se déconnecter » dans l’extension, VRM ouvert et connecté', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, sessionAppDe(M, U), U.id);
    if (!(await sw(ctx, ID))) { dit(false, '7 : le service worker démarre'); return; }
    const vt = await ouvrirVinted(ctx);
    const f0 = await ouvrirFeuille(ctx, ID, vt);
    if (f0.fr) await dansCadre(f0.fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const r = await connecteeA(ctx, ID, U.id);
    dit(!!r.v, '7 : (départ) reliée');
    const vrm = await pageVRM(ctx);
    const pop = await ouvrirPopup(ctx, ID);
    await attendreQue(async () => { const e = await lirePopup(pop); return e.etat === 'connecte' ? e : null; }, 8000);
    const sel = await toucherSeDeconnecter(pop);
    dit(sel, '7 : connectée, la fenêtre propose « Se déconnecter »');
    await attendre(1500);
    const juste = await sessionExt(ctx, ID);
    dit(juste === null, '7 : « Se déconnecter » efface la session de l’extension', JSON.stringify(juste));
    await pop.close().catch(() => {});
    if (vrm) await vrm.bringToFront().catch(() => {});
    // Le battement de l'app (20 s) a lieu : ça doit TENIR.
    await attendre(26000);
    const apres = await sessionExt(ctx, ID);
    mesure('7_reconnectee_seule_en_26_s', !!(apres && !apres.mort));
    dit(!apres, '7 : 26 s plus tard, VRM ouvert ne l’a PAS reconnectée en douce', JSON.stringify(apres));
    const { fr, l, c } = await ouvrirFeuille(ctx, ID, vt);
    await capture(vt, '7-deconnectee');
    dit(!!l && l.feuille && !!l.ligne && !!c && c.pleins === 1 && c.relier, '7 : l’icône ⇒ la feuille « Connecte VRM » (pas connectée) : UN plein, « Relier par vrm.center »', JSON.stringify(l && { f: l.feuille, ligne: l.ligne, n: c && c.pleins }));
    if (fr) await dansCadre(fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const r2 = await connecteeA(ctx, ID, U.id);
    mesure('7_ms_reconnexion_volontaire', r2.v ? r2.ms : null);
    dit(!!r2.v, '7 : puis « Relier par vrm.center » la relie (son geste)', `${r2.ms} ms`);
  });

  // ══ 8. DEUX COMPTES VRM ═══════════════════════════════════════════════════
  await cas(8, 'deux comptes VRM (extension sur A, VRM ouvert sur B)', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, sessionAppDe(M, U2), U2.id);
    if (!(await sw(ctx, ID))) { dit(false, '8 : le service worker démarre'); return; }
    const s = M.ouvrir(M.USERS.get(U.email));
    await dansSW(ctx, ID, async (a) => { await saveSession({ access_token: a.at, refresh_token: a.rt, expires_at: Date.now() + 3600e3, user_id: a.id, email: a.email, depuis: Date.now() }); }, { at: s.access_token, rt: s.refresh_token, id: U.id, email: U.email });
    const pop = await ouvrirPopup(ctx, ID);
    const a = await lirePopup(pop);
    dit(a.etat === 'connecte' && a.vrm.includes(U.email), '8 : la fenêtre nomme le compte A en service', a.texte);
    const ouvrirB = pop.locator('[data-ouvrir-vrm]').first();
    if (await ouvrirB.count().catch(() => 0) && await ouvrirB.isVisible().catch(() => false)) await ouvrirB.click().catch(() => {});
    const vrm = await pageVRM(ctx);
    if (vrm) await vrm.bringToFront().catch(() => {});
    const r = await connecteeA(ctx, ID, U2.id);
    mesure('8_bascule_vers_B_ms', r.v ? r.ms : null);
    const p2 = await ouvrirPopup(ctx, ID);
    const b = await attendreQue(async () => { const x = await lirePopup(p2); return x.etat === 'connecte' && x.vrm.includes(U2.email) ? x : null; }, 8000);
    await capture(p2, '8-deux-comptes');
    dit(!!b.v, '8 : après la bascule, la fenêtre nomme le compte B (celui de VRM ouvert)', JSON.stringify(b.v || {}));
  });

  // ══ 9. ORION SIMULÉ ═══════════════════════════════════════════════════════
  await cas(9, 'Orion simulé : pas de canal adressé ni de menu (la session passe par le pont)', async (M, ouvrir) => {
    const EXTO = preparerExt('ext-orion', { sansCanal: true });
    const IDO = extId(EXTO);
    const ctx = await ouvrir(EXTO, 'orion');
    await poserSessionApp(ctx, sessionAppDe(M, U), U.id);
    if (!(await sw(ctx, IDO))) { dit(false, '9 : le service worker démarre'); return; }
    await ouvrirVinted(ctx);
    const pop = await ouvrirPopup(ctx, IDO);
    const e0 = await lirePopup(pop);
    await capture(pop, '9-orion-fenetre');
    dit(e0.pleins === 1 && e0.chemin2 && e0.chemin1Offert, '9 : la fenêtre d’Orion : un bouton plein, les deux chemins', JSON.stringify({ n: e0.pleins, c2: e0.chemin2, c1: e0.chemin1Offert }));
    const t0 = Date.now();
    await toucherSeConnecter(pop);
    const r = await connecteeA(ctx, IDO, U.id);
    mesure('9_ms_orion', r.v ? Date.now() - t0 : null);
    dit(!!r.v, '9 : reliée par le pont (sans `externally_connectable`)', `${r.ms} ms`);
    const retour = await attendreQue(async () => /vinted\.fr/.test(await ongletActif(ctx, IDO)) ? true : null, 6000);
    mesure('9_revenu_sur_vinted', !!retour.v);
    dit(!!retour.v, '9 : on revient sur vinted.fr (Orion : la connexion ne fait plus « changer de page »)');
  });

  // ══ 10. MISE À JOUR DE VERSION ════════════════════════════════════════════
  await cas(10, 'mise à jour de version (dossier remplacé, ⟳)', async (M, ouvrir) => {
    const EXTV = preparerExt('ext-maj');
    const IDV = extId(EXTV);
    const ctx = await ouvrir(EXTV, 'maj');
    await poserSessionApp(ctx, sessionAppDe(M, U), U.id);
    if (!(await sw(ctx, IDV))) { dit(false, '10 : le service worker démarre'); return; }
    const vt = await ouvrirVinted(ctx);
    const f0 = await ouvrirFeuille(ctx, IDV, vt);
    if (f0.fr) await dansCadre(f0.fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const r = await connecteeA(ctx, IDV, U.id);
    dit(!!r.v, '10 : (départ) reliée');
    const mf = path.join(EXTV, 'manifest.json');
    const j = JSON.parse(fs.readFileSync(mf, 'utf8'));
    const nv = j.version.replace(/(\d+)$/, (x) => String(Number(x) + 1));
    j.version = nv; fs.writeFileSync(mf, JSON.stringify(j, null, 2));
    const b = path.join(EXTV, 'background.js');
    fs.writeFileSync(b, fs.readFileSync(b, 'utf8').replace(/const CODE_VERSION = '[\d.]+';/, `const CODE_VERSION = '${nv}';`));
    const cdpB = await ctx.browser().newBrowserCDPSession();
    const rech = await cdpB.send('Extensions.loadUnpacked', { path: EXTV }).catch((e) => ({ erreur: String(e.message || e) }));
    dit(rech && rech.id === IDV, '10 : le dossier remplacé est rechargé (même identifiant)', JSON.stringify(rech));
    await attendre(2000);
    const code = await attendreQue(async () => { const c = await dansSW(ctx, IDV, async () => CODE_VERSION); return c === nv ? c : null; }, 15000);
    dit(!!code.v, '10 : le nouveau code tourne', String(code.v));
    const s = await sessionExt(ctx, IDV);
    mesure('10_toujours_connectee_apres_maj', !!(s && !s.mort && s.user_id === U.id));
    dit(!!(s && !s.mort && s.user_id === U.id), '10 : toujours reliée après la mise à jour (rien à refaire)', JSON.stringify(s));
    const p2 = await ouvrirPopup(ctx, IDV);
    const e = await lirePopup(p2);
    dit(e.etat === 'connecte', '10 : la fenêtre dit « Connecté à VRM »', e.texte);
  });

  // ══ 11. WORKER TUÉ AU MILIEU ══════════════════════════════════════════════
  await cas(11, 'worker MV3 tué au milieu de la liaison ; attente sans suite bornée', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, null, U.id);
    if (!(await sw(ctx, ID))) { dit(false, '11 : le service worker démarre'); return; }
    const vt = await ouvrirVinted(ctx);
    const f0 = await ouvrirFeuille(ctx, ID, vt);
    if (f0.fr) await dansCadre(f0.fr, (R) => { R.querySelector('[data-cx-relier]').click(); return true; });
    const vrm = await pageVRM(ctx);
    dit(!!vrm, '11 : VRM s’ouvre');
    if (!vrm) return;
    await vrm.waitForSelector('input[type="password"]', { timeout: 30000 }).catch(() => {});
    const tue = await tuerSW(ctx, ID);
    dit(tue, '11 : le service worker est ARRÊTÉ (CDP ServiceWorker.stopWorker) pendant que VRM attend la connexion');
    const t0 = Date.now();
    await seConnecterDansVRM(vrm, U);
    const r = await connecteeA(ctx, ID, U.id);
    mesure('11_ms_liaison_apres_worker_tue', r.v ? Date.now() - t0 : null);
    dit(!!r.v, '11 : la liaison aboutit quand même (tout ce qu’elle attend est dans chrome.storage)', `${r.ms} ms`);
    // Une attente sans suite : un profil neuf, « Se connecter avec VRM » (Orion, la fenêtre), puis personne ne se connecte.
    const ctxB = await ouvrir(EXT, 'b');
    await poserSessionApp(ctxB, null, U.id);
    if (!(await sw(ctxB, ID))) { dit(false, '11 : le service worker démarre (profil b)'); return; }
    await ouvrirVinted(ctxB);
    const p2 = await ouvrirPopup(ctxB, ID);
    await toucherSeConnecter(p2);
    await attendre(2500);
    const p3 = await ouvrirPopup(ctxB, ID);
    const en = await lirePopup(p3);
    mesure('11_fenetre_en_attente', { etat: en.etat, phrase: en.phrase });
    dit(en.etat === 'attente' && !!en.phrase, '11 : pendant l’attente, la fenêtre DIT qu’elle attend VRM', en.texte);
    await capture(p3, '11-attente');
    await dansSW(ctxB, ID, async () => { const l = (await chrome.storage.local.get('vrmLiaison')).vrmLiaison || {}; l.demandeAt = Date.now() - 16 * 60000; await chrome.storage.local.set({ vrmLiaison: l }); });
    const p4 = await ouvrirPopup(ctxB, ID);
    const fin = await lirePopup(p4);
    mesure('11_fenetre_apres_15_min', { etat: fin.etat, phrase: fin.phrase });
    dit(fin.etat === 'deconnecte' && fin.pleins === 1, '11 : au-delà de 15 min, l’attente s’arrête : « pas connectée » et « Se connecter » à nouveau', fin.texte);
  });

  // ══ 12. ORION : E-MAIL + MOT DE PASSE DANS LA FENÊTRE ═══════════════════════
  await cas(12, 'Orion : e-mail + mot de passe VRM DANS la fenêtre, VRM jamais ouvert', async (M, ouvrir) => {
    const EXTX = preparerExt('ext-orion-mdp', { sansCanal: true });
    const IDX = extId(EXTX);
    const ctx = await ouvrir(EXTX, 'mdp-orion');
    if (!(await sw(ctx, IDX))) { dit(false, '12 : le service worker démarre'); return; }
    await ouvrirVinted(ctx);
    const pop = await ouvrirPopup(ctx, IDX);
    await deplierFormulaire(pop);
    await attendre(1500);   // la vérification anti-robot se rend (le faux Turnstile), comme ses yeux l'attendent
    const t0 = Date.now();
    await pop.fill('#mail', U.email).catch(() => {});
    await pop.fill('#pw', U.mdp).catch(() => {});
    await pop.locator('[data-me-connecter]').click().catch(() => {});
    const r = await connecteeA(ctx, IDX, U.id);
    mesure('12_ms_mot_de_passe_a_la_session', r.v ? Date.now() - t0 : null);
    dit(!!r.v, '12 : « Me connecter » relie l’extension au compte VRM', `${r.ms} ms`);
    dit(!ctx.pages().some((x) => /^https:\/\/vrm\.center\//.test(x.url())), '12 : aucun onglet VRM ouvert (on reste où l’on est)', ctx.pages().map((x) => x.url()).join(' '));
    // Reliée, la fenêtre se ferme d'elle-même et le panneau s'ouvre sur vinted.fr (5.453) : il retouche l'icône (la fenêtre).
    await attendre(1500);
    mesure('12_fenetre_fermee_apres_connexion', pop.isClosed());
    const p2 = pop.isClosed() ? await ouvrirPopup(ctx, IDX) : pop;
    const e = await attendreQue(async () => { const x = await lirePopup(p2); return x && x.etat === 'connecte' && /vendeur_a/.test(x.vinted) ? x : null; }, 12000);
    const x = e.v || await lirePopup(p2);
    await capture(p2, '12-orion-connecte');
    dit(x.etat === 'connecte' && x.vrm.includes(U.email) && /vendeur_a/.test(x.vinted), `12 : la fenêtre dit « Connecté à VRM · ${U.email} · Vinted : vendeur_a »`, x.texte);
  });

  // ══ 13. CHROME, AUCUN ONGLET DU SITE ═══════════════════════════════════════
  await cas(13, 'Chrome, aucun onglet du site : l’icône ouvre vrm.center, s’y connecter relie l’extension', async (M, ouvrir) => {
    const ctx = await ouvrir(EXT);
    await poserSessionApp(ctx, null, U.id);
    if (!(await sw(ctx, ID))) { dit(false, '13 : le service worker démarre'); return; }
    const neuf = ctx.pages()[0] || await ctx.newPage();
    await neuf.goto('about:blank').catch(() => {});
    await neuf.bringToFront().catch(() => {});
    const r0 = await icone(ctx, ID, '');
    const vrm = await pageVRM(ctx);
    dit(!!vrm, '13 : le toucher sur l’icône ouvre VRM (jamais un clic sans effet)', JSON.stringify({ r0, pages: ctx.pages().map((x) => x.url().slice(0, 60)) }));
    if (!vrm) return;
    const champ = await vrm.waitForSelector('input[type="password"]', { timeout: 25000 }).then(() => true, () => false);
    await capture(vrm, '13-vrm-depuis-icone');
    dit(champ, '13 : VRM s’ouvre sur l’écran de CONNEXION (e-mail, mot de passe), pas sur la vitrine', vrm.url());
    const t0 = Date.now();
    await seConnecterDansVRM(vrm, U);
    const r = await connecteeA(ctx, ID, U.id, 30000);
    mesure('13_ms_connexion_vrm_a_la_session', r.v ? Date.now() - t0 : null);
    dit(!!r.v, '13 : se connecter dans VRM relie l’extension', `${r.ms} ms`);
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  if (process.env.BANC_MESURES) fs.writeFileSync(process.env.BANC_MESURES, JSON.stringify({ extension: VERSION, ok, ko, mesures: MESURES }, null, 2));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  process.exit(ko ? 1 : 0);
})();
