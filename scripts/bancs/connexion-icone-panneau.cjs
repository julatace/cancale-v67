require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PAS CONNECTÉ : TOUT MÈNE AU PANNEAU » — la VRAIE extension chargée (29 nov., ext. 5.460.1)
//
//  Julien, 29 nov. : « je veux que tu enlèves cet option de connexion et que lorsque on appuie et que on est pas co sur
//  l'extension ca ouvre le panneau au lieu d'un petit onglet de merde, directement dans le panneau avec captcha etc ».
//
//  Vrai Chromium, `--load-extension` (service worker MV3, scripts de contenu, cadre popup.html?mode=carte). Le réseau est
//  servi par le banc (aucune requête ne sort) : une page vinted.fr minimale, la VRAIE page de vérification de vrm.center
//  (public/verif-extension.*) et un faux Turnstile (`_faux-turnstile.cjs`), `/auth/v1/settings` de Supabase.
//   I1  l'icône (pas connecté) — `surClicIcone`, joué dans le service worker : le panneau s'ouvre DANS l'onglet vinted.fr
//       (le cadre de connexion de l'extension y apparaît), aucun onglet ni fenêtre de plus, la page n'est pas rechargée ;
//       la vérification anti-robot s'affiche dans le panneau.
//   I2  le menu de l'icône n'a plus « Connexion à VRM » (`contextMenus.update` sur cet identifiant échoue).
//   I3  la fenêtre de connexion ouverte dans un onglet (ancien lien) ⇒ l'onglet se ferme, le panneau s'ouvre sur vinted.fr.
//   I4  « Continuer avec Google » dans le panneau ⇒ l'onglet vinted.fr part chez Supabase/Google ; aucune petite fenêtre,
//       aucun onglet de plus.
//  Captures : $BANC_CAPTURES (défaut scripts/bancs/captures/) — `icone-panneau-{1512,390}.png`.
//  `BANC_EXT=<dossier>` : une autre extension (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { servirVerif } = require('./_faux-turnstile.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const SORTIE = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-icone-panneau-'));
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const extId = (dir) => crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const PAGE_VINTED = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Vinted</title></head><body style="margin:0;font:16px system-ui;background:#fff"><header style="height:64px;border-bottom:1px solid #ddd;display:flex;align-items:center;padding:0 24px;font-weight:700;color:#09B1BA">Vinted (page du banc)</header><main style="padding:24px"><h1>Mes annonces</h1><p>Une annonce à moitié remplie : <input id="champ" value="Nike Cortez"></p></main></body></html>';
const PAGE_FOURN = '<!doctype html><meta charset="utf-8"><title>Fournisseur</title><p>faux fournisseur</p>';

async function lancer(largeur) {
  const d = path.join(TMP, 'ext-' + largeur);
  fs.cpSync(EXT0, d, { recursive: true });
  const id = extId(d);
  const args = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-extension-debugging', `--disable-extensions-except=${d}`, `--load-extension=${d}`];
  const ctx = await pw.chromium.launchPersistentContext(path.join(TMP, 'profil-' + largeur), { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: largeur === 390 ? { width: 390, height: 844 } : { width: 1512, height: 900 }, args });
  const journal = { supabase: [], fournisseur: [] };
  // Seule aide au banc : dans les pages de l'EXTENSION (le cadre de connexion), la racine fermée du formulaire est rendue
  // lisible par le banc (`__racine`), comme panneau-connexion.cjs. Rien d'autre ne change.
  await ctx.addInitScript(() => {
    if (location.protocol !== 'chrome-extension:') return;
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { const r = orig.call(this, o); try { window.__racine = r; } catch (_) {} return r; };
  });
  await ctx.route(/^https?:\/\//, (r) => {
    const u = r.request().url();
    if (servirVerif(r)) return;
    if (/^https:\/\/www\.vinted\.fr\//.test(u)) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE_VINTED });
    if (/\.supabase\.co\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true, google: true, discord: true }, mailer_autoconfirm: false }) });
    if (/\.supabase\.co\/auth\/v1\/authorize/.test(u)) { journal.fournisseur.push(u); return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE_FOURN }); }
    if (/\.supabase\.co\//.test(u)) { journal.supabase.push(u); return r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"banc"}' }); }
    if (/^https:\/\/vrm\.center\//.test(u)) return r.fulfill({ status: 404, body: '' });
    return r.abort();
  });
  return { ctx, id, journal };
}
async function sw(ctx, id, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${id}/`)).reverse()) {
      const pret = await Promise.race([s.evaluate(() => typeof surClicIcone === 'function' && typeof loadSession === 'function').catch(() => false), attendre(1500).then(() => false)]);
      if (pret) return s;
    }
    await attendre(200);
  }
  return null;
}
const cadreConnexion = (pg, id) => pg.frames().find((f) => f.url().startsWith(`chrome-extension://${id}/popup.html?mode=carte`)) || null;
const attendreQue = async (fn, ms, pas = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await Promise.resolve().then(fn).catch(() => null); if (v) return v; await attendre(pas); } return null; };

async function cas(largeur) {
  console.log(`\n── ${largeur} px`);
  const { ctx, id, journal } = await lancer(largeur);
  try {
    const w = await sw(ctx, id);
    dit(!!w, `${largeur} : le service worker de la vraie extension démarre`);
    if (!w) return;
    const vt = ctx.pages()[0] || await ctx.newPage();
    await vt.goto('https://www.vinted.fr/member/items').catch(() => {});
    await attendre(1500);
    let charges = 0; vt.on('framenavigated', (f) => { if (f === vt.mainFrame()) charges++; });
    dit(!cadreConnexion(vt, id), `${largeur} : avant le toucher, aucun cadre de connexion dans la page`);
    const pagesAvant = ctx.pages().length;
    // ── I1 : l'icône, pas connecté.
    const r = await w.evaluate(async () => {
      const t = (await chrome.tabs.query({ url: 'https://www.vinted.fr/*' }))[0];
      const s = await loadSession();
      await surClicIcone(t);
      return { tab: t && t.id, connecte: !!(s && !s.mort && s.refresh_token) };
    }).catch((e) => ({ erreur: String(e.message || e) }));
    dit(r && r.connecte === false, `I1 ${largeur} : l’extension n’est pas connectée`, JSON.stringify(r));
    const cadre = await attendreQue(() => cadreConnexion(vt, id), 8000);
    dit(!!cadre, `I1 ${largeur} : le toucher sur l’icône ouvre le PANNEAU dans l’onglet vinted.fr (cadre de connexion de l’extension)`, vt.frames().map((f) => f.url().slice(0, 80)).join(' | '));
    await attendre(800);
    dit(ctx.pages().length === pagesAvant && !ctx.pages().some((p) => /popup\.html|vrm\.center/.test(p.url())), `I1 ${largeur} : aucun onglet ni fenêtre de plus (ni popup.html, ni vrm.center)`, ctx.pages().map((p) => p.url()).join(', '));
    dit(charges === 0 && (await vt.evaluate(() => document.getElementById('champ') && document.getElementById('champ').value).catch(() => '')) === 'Nike Cortez', `I1 ${largeur} : la page n’est pas rechargée (le champ à moitié rempli reste)`, String(charges));
    // La vérification anti-robot dans le panneau (le faux Turnstile rend « Réussi » dans la vraie page de vrm.center).
    const verif = await attendreQue(() => vt.frames().find((f) => /^https:\/\/vrm\.center\/verif-extension\.html/.test(f.url())), 8000);
    const reussi = verif ? await attendreQue(async () => /Réussi/.test(await verif.evaluate(() => document.body.innerText).catch(() => '')), 6000) : null;
    dit(!!verif && !!reussi, `I1 ${largeur} : la vérification anti-robot s’affiche DANS le panneau`, verif ? verif.url().slice(0, 80) : 'aucun cadre de vérification');
    const lireChamps = () => (cadre ? cadre.evaluate(() => { const q = (x) => (window.__racine || document).querySelector(x); const f = q('[data-fournisseurs-carte]'); return { racine: !!window.__racine, mail: !!q('#vrm-cx-mail'), mdp: !!q('#vrm-cx-mdp'), google: !!q('[data-fournisseur="google"]'), oauth: f ? f.getAttribute('data-oauth') : null }; }).catch(() => null) : null);
    const champs = (await attendreQue(async () => { const c = await lireChamps(); return c && c.mail && c.google ? c : null; }, 6000)) || (await lireChamps());
    dit(!!champs && champs.mail && champs.mdp, `I1 ${largeur} : e-mail et mot de passe dans le panneau`, JSON.stringify(champs));
    fs.mkdirSync(SORTIE, { recursive: true });
    await vt.screenshot({ path: path.join(SORTIE, `icone-panneau-${largeur}.png`) }).catch(() => {});
    // ── I2 : plus d'entrée « Connexion à VRM » dans le menu de l'icône.
    const menu = await w.evaluate(() => new Promise((res) => { try { chrome.contextMenus.update('vrm-connexion', { title: 'x' }, () => { const e = chrome.runtime.lastError; res({ existe: !e }); }); } catch (e) { res({ existe: false }); } })).catch((e) => ({ erreur: String(e.message || e) }));
    const etat = await w.evaluate(() => new Promise((res) => { try { chrome.contextMenus.update('vrm-etat', {}, () => { const e = chrome.runtime.lastError; res({ existe: !e }); }); } catch (e) { res({ existe: false }); } })).catch(() => null);
    dit(menu && menu.existe === false && etat && etat.existe === true, `I2 ${largeur} : le menu de l’icône n’a plus « Connexion à VRM » (« État de l’extension » reste)`, JSON.stringify({ menu, etat }));
    // ── I4 : Google depuis le panneau ⇒ CET onglet part chez le fournisseur ; aucune fenêtre, aucun onglet de plus.
    if (cadre && champs && champs.google) {
      const avant = ctx.pages().length;
      await cadre.evaluate(() => (window.__racine || document).querySelector('[data-fournisseur="google"]').click()).catch(() => {});
      const parti = await attendreQue(() => /\.supabase\.co\/auth\/v1\/authorize\?provider=google/.test(vt.url()), 8000);
      await attendre(500);
      dit(!!parti, `I4 ${largeur} : « Continuer avec Google » ⇒ l’onglet vinted.fr part chez le fournisseur (retour prévu sur sa page)`, vt.url().slice(0, 120));
      dit(ctx.pages().length === avant, `I4 ${largeur} : aucune petite fenêtre, aucun onglet de plus`, ctx.pages().map((p) => p.url().slice(0, 80)).join(', '));
    } else dit(false, `I4 ${largeur} : le bouton Google est dans le panneau`, JSON.stringify(champs));
    // ── I3 : la fenêtre de connexion dans un onglet (ancien lien) ⇒ le panneau.
    await vt.goto('https://www.vinted.fr/member/items').catch(() => {});
    await attendre(1500);
    const tabId = await w.evaluate(async () => ((await chrome.tabs.query({ url: 'https://www.vinted.fr/*' }))[0] || {}).id).catch(() => null);
    const pop = await ctx.newPage();
    await pop.goto(`chrome-extension://${id}/popup.html?mode=onglet&depuis=${tabId}`).catch(() => {});
    const ferme = await attendreQue(() => pop.isClosed(), 8000);
    const cadre3 = await attendreQue(() => cadreConnexion(vt, id), 8000);
    dit(!!ferme, `I3 ${largeur} : la fenêtre de connexion ouverte dans un onglet se ferme d’elle-même`, pop.isClosed() ? '' : pop.url());
    dit(!!cadre3, `I3 ${largeur} : … et le panneau s’ouvre sur l’onglet vinted.fr d’où l’on venait`);
  } finally { await ctx.close().catch(() => {}); }
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  console.log(`extension ${JSON.parse(fs.readFileSync(path.join(EXT0, 'manifest.json'), 'utf8')).version}`);
  for (const l of [1512, 390]) { try { await cas(l); } catch (e) { dit(false, `${l} : le cas a tourné jusqu’au bout`, String(e && e.stack || e).slice(0, 300)); } }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} connexion-icone-panneau : ${ok} verts, ${ko} rouges  (captures : ${SORTIE})`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ le banc est tombé :', e && e.message); process.exit(1); });
