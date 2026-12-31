// ════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « TUTO RELIER MA BOÎTE » (13 déc., lot tuto-boite) — node scripts/bancs/tuto-boite.cjs (après npm run build)
// ════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien, 13 déc. : « un tuto hyper incroyable avec une voix off, une description … pour que tout le monde
//  puisse parfaitement relier sa boîte mail ». Le banc joue le VRAI parcours (E-mails → Relier → Gmail →
//  « Voir le tuto ») sur une base vide inventée, à 390 px tactile et à 1512 px, clair et sombre :
//   T1  le tuto s'ouvre sur l'idée, puis AVANCE SEUL (la voix finie, l'animation jouée) ;
//   T2  la voix DIT le titre et la phrase, sans « ⚙ » ni « → » (dits en mots), dans la langue de VRM ;
//   T3  la souris GLISSE (sa position change) et la cible se surligne ; la légende est toujours écrite ;
//   T4  Pause : plus rien n'avance, la voix se tait ; Lire repart ;
//   T5  sans bonne voix : le bouton du son est éteint et le dit, le tuto avance quand même ;
//   T6  le dernier chapitre : UN plein « Je commence », qui ferme et coupe la voix ;
//   T7  qualité : contrastes ≥ 4,5, ≥ 13 px, cibles ≥ 44, rien de coupé, aucune erreur, aucune écriture ;
//   T8  iCloud : l'étape des transporteurs, six mots, un toucher copie LE mot ;
//   T9  mouvement réduit : aucune souris, la scène posée dans son état final.
//  Captures dans CAPTURE_DIR (hors dépôt). `BANC_SEUL=390-sombre` pour une seule combinaison.
// ════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
require('./_garde-reseau.cjs');   // la garde réseau, posée par le banc lui-même (audit-garde-bancs G1)
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 7983);
const CAPT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'banc-tuto-boite');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 24 * 3600e3, user: { id: '22222222-2222-2222-2222-222222222222', email: 'vendeuse@exemple.test' } };
const ADRESSE = 'vendeuse-k7p2@recu-vrm.exemple';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// Une fausse voix du navigateur : elle NOTE ce qu'on lui fait dire et « finit » après 500 ms.
const VOIX = ([avecVoix]) => {
  const dits = []; window.__dits = dits; window.__coupes = 0;
  const voix = avecVoix ? [{ name: 'Google français', voiceURI: 'Google français', lang: 'fr-FR' }, { name: 'Thomas', voiceURI: 'compact.Thomas', lang: 'fr-FR' }] : [{ name: 'Thomas', voiceURI: 'compact.Thomas', lang: 'fr-FR' }];
  let courant = null, h = 0;
  const s = {
    getVoices: () => voix, speaking: false,
    speak(u) { courant = u; dits.push({ texte: u.text, voix: u.voice && u.voice.name, lang: u.lang }); clearTimeout(h); h = setTimeout(() => { if (courant === u && u.onend) u.onend({}); }, 500); },
    cancel() { window.__coupes++; clearTimeout(h); courant = null; }, pause() {}, resume() {},
    addEventListener() {}, removeEventListener() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
};

async function ouvrir(nav, { viewport, tactile, sombre, avecVoix = true, reduit = false }) {
  const ctx = await nav.newContext({ viewport, hasTouch: tactile, isMobile: tactile, colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', timezoneId: 'Europe/Paris', locale: 'fr-FR', permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.setDefaultTimeout(10000);
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(([s, sombre]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); /* le navigateur est déjà à ce compte (sinon `ensureLocalOwner` efface tout, Bienvenue comprise) */ localStorage.setItem('vrm_bienvenue_vue', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_design_v2', '1'); /* (30 déc., lancement) le tuto DESSINÉ ne paraît plus sans vrai film : rouvert ici pour être vérifié */ localStorage.setItem('vrm_tuto_dessine', '1'); } catch (_) {} }, [SESSION, sombre]);
  await pg.addInitScript(VOIX, [avecVoix]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => (r.request().method() !== 'GET' ? r.fulfill({ status: 201, contentType: 'application/json', body: '' }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' })));
  const etat = { appels: [] };
  await pg.route('**/api/**', (r) => {
    const u = new URL(r.request().url());
    const q = Object.fromEntries(u.searchParams.entries());
    if (q.mode === 'confidentialite') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: SESSION.user.id }) });
    etat.appels.push({ chemin: u.pathname, q, m: r.request().method() });
    if (u.pathname === '/api/email-rattacher' && q.mode === 'adresse-unique') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pret: true, adresse: ADRESSE, actif: true, dernier: null, essai: null, code: null }) });
    if (u.pathname === '/api/email-rattacher' && q.mode === 'journal') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, page: 0, parPage: 50, suite: false, emails: [], compteurs: { sur: 0, plus: false, integre: 0, aVerifier: 0, erreur: 0, incompris: 0, nonLus: 0, parRubrique: { ventes: 0, achats: 0, codes: 0, colis: 0, offres: 0, autres: 0 } }, adresses: [], lus: 'lu', dernierAt: null }) });
    if (q.mode === 'liste') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, emails: [] }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=emails`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(2500);
  return { ctx, pg, erreurs, etat };
}

// Jusqu'au tuto : Relier → la messagerie → l'écran de l'adresse → « Voir le tuto ».
async function versTuto(pg, messagerie) {
  await pg.locator('[data-boite-etat="vide"] [data-boite-etat-geste="relier"]').click();
  const r = pg.locator('[data-relier-ma-boite]');
  await r.locator('[data-relier-ecran="messagerie"]').waitFor({ timeout: 8000 });
  await r.locator(`[data-fournisseur="${messagerie}"]`).click();
  await r.locator('[data-relier-ecran="adresse"]').waitFor();
  return r;
}

const QUALITE = () => {
  const lum = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const alpha = (c) => { const m = String(c).match(/[\d.]+/g); return m && m.length >= 4 ? Number(m[3]) : 1; };
  const fondDe = (n) => { for (let x = n; x; x = x.parentElement) { const bg = getComputedStyle(x).backgroundColor; if (bg && alpha(bg) >= 0.99) return bg; } return getComputedStyle(document.body).backgroundColor; };
  const racine = document.querySelector('[data-tuto-boite]');
  const vu = (n) => { const r = n.getBoundingClientRect(); return r.width > 2 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; };
  const bas = [], petits = [], coupes = [];
  for (const n of racine.querySelectorAll('*')) {
    if (!vu(n)) continue;
    if (![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
    const s = getComputedStyle(n);
    const L1 = lum(s.color), L2 = lum(fondDe(n));
    if (L1 != null && L2 != null) { const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); if (cr < 4.5) bas.push(`${n.className}:${n.textContent.trim().slice(0, 20)}=${cr.toFixed(2)}`); }
    if (parseFloat(s.fontSize) < 13) petits.push(`${n.className}:${s.fontSize}`);
    if (s.textOverflow !== 'ellipsis' && n.scrollWidth > n.clientWidth + 1 && s.overflow !== 'visible' && s.overflowX !== 'visible') coupes.push(`${n.className}:${n.textContent.trim().slice(0, 30)}`);
  }
  const cibles = [...racine.querySelectorAll('button:not(.n-tuto-seg), a[href]')].filter(vu).map((n) => { const r = n.getBoundingClientRect(); return { k: n.className + '|' + (n.getAttribute('aria-label') || n.textContent).trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44);
  const pleins = [...racine.querySelectorAll('[data-n-variante="plein"]')].filter(vu).length;
  return { bas, petits, coupes, cibles, pleins, cote: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
};
const chapitre = (pg) => pg.locator('[data-tuto-boite]').getAttribute('data-tuto-chapitre');

(async () => {
  fs.mkdirSync(CAPT, { recursive: true });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const seul = process.env.BANC_SEUL || '';
  const COMBOS = [];
  for (const [l, h, tactile] of [[390, 844, true], [1512, 945, false]]) for (const sombre of [true, false]) COMBOS.push({ nom: `${l}-${sombre ? 'sombre' : 'clair'}`, viewport: { width: l, height: h }, tactile, sombre });
  for (const c of COMBOS.filter((x) => !seul || x.nom === seul)) {
    const { nom } = c;
    console.log(`\n── ${nom}`);
    const { ctx, pg, erreurs, etat } = await ouvrir(nav, c);
    await essaie('tuto ' + nom, async () => {
      const r = await versTuto(pg, 'gmail');
      await pg.screenshot({ path: path.join(CAPT, `0-lanceur-${nom}.png`) });
      await r.locator('[data-tuto-ouvrir]').click();
      const f = pg.locator('[data-tuto-boite="gmail"]');
      await f.waitFor();
      dit(await chapitre(pg) === 'idee', `${nom} : T1 — le tuto s'ouvre sur l'idée`, await chapitre(pg));
      await pg.waitForTimeout(1600);
      await pg.screenshot({ path: path.join(CAPT, `1-idee-${nom}.png`) });
      // T1 : il avance seul (voix finie à 500 ms, animation ≈ 3,4 s + 0,7 s).
      await pg.waitForFunction(() => document.querySelector('[data-tuto-boite]').getAttribute('data-tuto-chapitre') === 'adresse', null, { timeout: 9000 });
      dit(true, `${nom} : T1 — le tuto passe SEUL au chapitre suivant (l'adresse)`);
      await pg.waitForTimeout(2600);
      await pg.screenshot({ path: path.join(CAPT, `2-adresse-${nom}.png`) });
      // T3 : vers l'étape 1 de Gmail, la souris glisse et la ligne se surligne.
      // (30 déc.) Le chapitre « adresse » passe SEUL au suivant ≈ 4,1 s après son entrée (voix finie + animation 3,4 s + 0,7 s) :
      // 2,6 s d'attente + une capture lente sur la CI, et « Suivant » partait déjà de gmail.1 (⇒ gmail.2, rouge en CI seulement).
      // On revient d'un toucher sur le segment « adresse » (le chapitre repart de zéro), puis « Suivant » aussitôt : plus de course.
      await f.locator('.n-tuto-seg').nth(1).click();
      dit(await chapitre(pg) === 'adresse', `${nom} : T4 — un segment ramène à son chapitre`, await chapitre(pg));
      await f.locator('[data-tuto-suivant]').click();
      dit(await chapitre(pg) === 'gmail.1', `${nom} : T4 — « Suivant » va au chapitre d'après`, await chapitre(pg));
      const pos = async () => pg.evaluate(() => { const s = document.querySelector('.n-tuto-souris'); return s ? s.style.transform : ''; });
      await pg.waitForTimeout(400); const p1 = await pos();
      await pg.waitForTimeout(1700); const p2 = await pos();
      const surligne = await f.locator('.n-tuto-menu [data-surligne="1"]').count();
      dit(p1 && p2 && p1 !== p2 && surligne === 1, `${nom} : T3 — la souris glisse vers la ligne, puis la ligne se surligne`, JSON.stringify({ p1, p2, surligne }));
      await pg.waitForTimeout(500);
      await pg.screenshot({ path: path.join(CAPT, `3-gmail1-${nom}.png`) });
      const leg = await pg.evaluate(() => { const l = document.querySelector('[data-tuto-legende]'); const r = l.getBoundingClientRect(); return { t: l.textContent, vu: r.height > 0 && r.bottom <= innerHeight }; });
      dit(/transfert de Gmail/.test(leg.t) && /Voir tous les paramètres/.test(leg.t) && leg.vu, `${nom} : T3 — la légende écrite (titre + phrase), visible`, JSON.stringify(leg));
      // T2 : ce que la voix a dit.
      const dits = await pg.evaluate(() => window.__dits);
      const g1 = dits.find((d) => /transfert de Gmail/.test(d.texte));
      dit(g1 && !/[⚙→«»]/.test(g1.texte) && /roue dentée/.test(g1.texte) && /puis/.test(g1.texte) && g1.voix === 'Google français' && /^fr/.test(g1.lang),
        `${nom} : T2 — la voix dit le titre et la phrase, « ⚙ » et « → » en mots, voix de qualité (jamais la compacte), en français`, JSON.stringify(g1));
      dit(dits.some((d) => /arrivent dans VRM/.test(d.texte)), `${nom} : T2 — l'idée a été dite`, dits.map((d) => d.texte.slice(0, 30)).join(' | '));
      // T4 : pause.
      await f.locator('[data-tuto-lire]').click();
      const avantPause = await chapitre(pg); const coupes = await pg.evaluate(() => window.__coupes);
      await pg.waitForTimeout(6500);
      dit(await chapitre(pg) === avantPause && coupes > 0 && await f.getAttribute('data-tuto-lecture') === '0', `${nom} : T4 — en pause, rien n'avance (6,5 s) et la voix est coupée`, JSON.stringify({ avantPause, apres: await chapitre(pg), coupes }));
      await pg.screenshot({ path: path.join(CAPT, `4-pause-${nom}.png`) });
      await f.locator('[data-tuto-lire]').click();
      dit(await f.getAttribute('data-tuto-lecture') === '1', `${nom} : T4 — « Lire » repart`);
      // Chaque chapitre : la qualité.
      const quals = [];
      for (let k = 0; k < 12 && (await chapitre(pg)) !== 'fin'; k++) {
        await f.locator('[data-tuto-suivant]').click();
        const ch = await chapitre(pg);
        if (ch === 'fin') break;
        await pg.waitForTimeout(2900);   // l'effet joué (frappe comprise), avant le passage seul (≥ 4,1 s)
        const Q = await pg.evaluate(QUALITE);
        quals.push({ ch, ...Q });
        if (['gmail.2', 'gmail.3', 'gmail.4', 'gmail.6', 'gmail.7', 'essai'].includes(ch)) await pg.screenshot({ path: path.join(CAPT, `5-${ch}-${nom}.png`) });
      }
      const mauvais = quals.filter((q) => q.bas.length || q.petits.length || q.coupes.length || q.cibles.length || q.cote || q.pleins !== 0);
      dit(!mauvais.length && quals.length >= 4, `${nom} : T7 — chaque chapitre : contrastes ≥ 4,5, ≥ 13 px, cibles ≥ 44, rien de coupé, aucun plein avant la fin`, JSON.stringify(mauvais.slice(0, 2)));
      // T6 : la fin.
      dit(await chapitre(pg) === 'fin', `${nom} : T6 — le dernier chapitre, « À toi de jouer »`, await chapitre(pg));
      await pg.waitForTimeout(800);
      const Qf = await pg.evaluate(QUALITE);
      dit(Qf.pleins === 1 && await f.locator('[data-tuto-commencer]').count() === 1 && await f.locator('[data-tuto-revoir]').count() === 1, `${nom} : T6 — UN plein « Je commence », et « Revoir »`, JSON.stringify(Qf));
      await pg.screenshot({ path: path.join(CAPT, `6-fin-${nom}.png`) });
      const c0 = await pg.evaluate(() => window.__coupes);
      await f.locator('[data-tuto-commencer]').click();
      await pg.waitForFunction(() => !document.querySelector('[data-tuto-boite] .n-tuto'), null, { timeout: 4000 }).catch(() => {});
      dit(await pg.evaluate(() => !document.querySelector('[data-tuto-boite] .n-tuto') || document.querySelector('[data-tuto-boite]').getBoundingClientRect().height === 0) && (await pg.evaluate(() => window.__coupes)) > c0,
        `${nom} : T6 — « Je commence » ferme le tuto et coupe la voix`);
      dit(await r.locator('[data-relier-ecran="adresse"]').count() === 1, `${nom} : T6 — retour au parcours, au même écran`);
      // Ouvert depuis une étape : le tuto part de CETTE étape.
      await r.locator('[data-suivant]').click();
      await r.locator('[data-relier-ecran="gmail.1"]').waitFor();
      await r.locator('[data-tuto-ouvrir]').click();
      await f.waitFor();
      dit(await chapitre(pg) === 'gmail.1', `${nom} : ouvert depuis l'étape 1, le tuto part de l'étape 1`, await chapitre(pg));
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(500);
      const ecrits = etat.appels.filter((a) => a.m !== 'GET' && a.chemin === '/api/email-rattacher');
      dit(!ecrits.length, `${nom} : T7 — le tuto n'écrit RIEN`, JSON.stringify(ecrits.slice(0, 2)));
      dit(!erreurs.length, `${nom} : T7 — aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
    });
    await ctx.close();

    if (c.nom === '390-sombre' || c.nom === '1512-clair' || seul) {
      // T5 : sans bonne voix.
      const b = await ouvrir(nav, { ...c, avecVoix: false });
      await essaie('sans voix ' + nom, async () => {
        const r = await versTuto(b.pg, 'gmail');
        await r.locator('[data-tuto-ouvrir]').click();
        const f = b.pg.locator('[data-tuto-boite="gmail"]'); await f.waitFor();
        const son = f.locator('[data-tuto-son]');
        dit(await son.getAttribute('data-tuto-son') === 'aucune' && await son.isDisabled() && /voix/i.test(await son.getAttribute('aria-label') || '') && await f.locator('[data-tuto-sans-voix]').count() === 1,
          `${nom} : T5 — sans bonne voix, le son est éteint et le dit (jamais la voix compacte)`);
        await b.pg.waitForTimeout(800);
        await b.pg.screenshot({ path: path.join(CAPT, `7-sans-voix-${nom}.png`) });
        await b.pg.waitForFunction(() => document.querySelector('[data-tuto-boite]').getAttribute('data-tuto-chapitre') === 'adresse', null, { timeout: 9000 });
        dit((await b.pg.evaluate(() => window.__dits.length)) === 0, `${nom} : T5 — le tuto avance quand même, rien n'est dit`);
      });
      await b.ctx.close();
      // T8 : iCloud, les transporteurs.
      const ic = await ouvrir(nav, c);
      await essaie('icloud ' + nom, async () => {
        const r = await versTuto(ic.pg, 'icloud');
        for (const v of ['icloud.1', 'icloud.2', 'icloud.3', 'icloud.4']) { await r.locator('[data-suivant]').click(); await r.locator(`[data-relier-ecran="${v}"]`).waitFor(); }
        const mots = await r.locator('[data-copier-mots] [data-mot]').evaluateAll((l) => l.map((n) => n.dataset.mot));
        dit(mots.join() === 'vinted,mondialrelay,chronopost,relaiscolis,leboncoin,ebay,vestiairecollective,colissimo,laposte.fr,dpd,gls-,ups.com', `${nom} : T8 — iCloud : l'étape des transporteurs, une règle par mot`, mots.join());
        await r.locator('[data-mot="mondialrelay"]').click();
        await ic.pg.waitForTimeout(200);
        const presse = await ic.pg.evaluate(() => navigator.clipboard.readText()).catch(() => '');
        dit(presse === 'mondialrelay' && await r.locator('[data-mot="mondialrelay"][data-copie="ok"]').count() === 1, `${nom} : T8 — un toucher copie LE mot, et le dit`, presse);
        const h = await r.locator('[data-mot]').first().evaluate((n) => n.getBoundingClientRect().height);
        dit(h >= 44, `${nom} : T8 — chaque mot ≥ 44 px`, h);
        await ic.pg.screenshot({ path: path.join(CAPT, `8-icloud4-${nom}.png`) });
        await r.locator('[data-tuto-ouvrir]').click();
        const f = ic.pg.locator('[data-tuto-boite="icloud"]'); await f.waitFor();
        dit(await chapitre(ic.pg) === 'icloud.4', `${nom} : T8 — le tuto d'iCloud part de l'étape des transporteurs`, await chapitre(ic.pg));
        await ic.pg.waitForTimeout(2600);
        const tape = await f.locator('.n-tuto-saisie').textContent();
        dit(/mondialrelay/.test(tape), `${nom} : T8 — la scène frappe « mondialrelay »`, tape);
        await ic.pg.screenshot({ path: path.join(CAPT, `9-tuto-icloud4-${nom}.png`) });
      });
      await ic.ctx.close();
      // T9 : mouvement réduit.
      const m = await ouvrir(nav, { ...c, reduit: true });
      await essaie('réduit ' + nom, async () => {
        const r = await versTuto(m.pg, 'gmail');
        await r.locator('[data-suivant]').click(); await r.locator('[data-relier-ecran="gmail.1"]').waitFor();
        await r.locator('[data-tuto-ouvrir]').click();
        const f = m.pg.locator('[data-tuto-boite="gmail"]'); await f.waitFor();
        await m.pg.waitForTimeout(300);
        dit(await f.locator('.n-tuto-souris').count() === 0 && await f.locator('.n-tuto-menu [data-surligne="1"]').count() === 1, `${nom} : T9 — mouvement réduit : aucune souris, la ligne déjà surlignée`);
      });
      await m.ctx.close();
    }
  }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} ${ko} rouge(s), ${ok} vert(s) — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
