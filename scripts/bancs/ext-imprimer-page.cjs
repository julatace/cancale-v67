// ════════════════════════════════════════════════════════════════════════════
//  BANC « IMPRIMER DEPUIS L'EXTENSION » — LA VRAIE EXTENSION, LE VRAI PANNEAU, UN VRAI CHROMIUM (2 janv. 2027)
//  Julien : « quand je sélectionne deux bordereaux à imprimer […] ça me fait une page blanche About Blank et on voit pas le processus,
//  on voit pas du tout l'animation comme dans l'application ».
//  Faux vinted.fr et fausse base locaux (_e2e-monde.cjs), bordereaux INVENTÉS (_bordereaux-inventes.cjs) ; rien ne sort.
//   A  Tout VRM : 2 bordereaux cochés dans le panneau ⇒ un onglet de l'extension (jamais about:blank), le déroulé, le PDF réuni :
//      2 bordereaux, chacun SON N° ; aucune question ; « Imprimer » appelle l'impression UNE fois ; « Il en manque » ne réimprime qu'eux.
//   B  1 bordereau ; C  20 bordereaux d'un coup.
//   D  l'onglet CACHÉ pendant le travail (Chrome n'appelle alors jamais `requestAnimationFrame`) ⇒ le PDF se prépare quand même.
//   E  un bordereau illisible : nommé, avec sa raison ; les autres s'impriment.
//   F  9,99 € : la question UNE fois (« le dernier mot de la description »), rangée, puis jamais redemandée ; le mot est dans le PDF ;
//      jamais le N° de VRM. Réglable ensuite (la feuille « Étiquettes » s'ouvre sur son choix).
//   G  deux articles sous le même N° : la question d'abord ; « Annuler » ⇒ rien. H  l'offre pas lue ⇒ le titre, et c'est dit.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge. `--seul A,F`. Captures : $BANC_CAPTURES.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { monde, certificat, jetonVinted, HOTES } = require('./_e2e-monde.cjs');
const { fabriquer } = require('./_bordereaux-inventes.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const PORT = Number(process.env.BANC_PORT) || 9920, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-imprimer-'));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const SEUL = arg('--seul') ? arg('--seul').split(',') : null, veut = (x) => !SEUL || SEUL.includes(x), SORTIE = process.env.BANC_CAPTURES || '';
if (SORTIE) fs.mkdirSync(SORTIE, { recursive: true });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0; const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } };
const extId = (d) => crypto.createHash('sha256').update(path.resolve(d)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const U = { id: 'cccccccc-0000-4000-8000-000000000021', email: 'imprimer@exemple.test', mdp: 'mdp-imprimer' }, UID = '401';
const TX = (i) => String(71000000000 + i), N = 21;
const OFFRES = {
  illimite: { ok: true, obligatoire: true, plan: 'illimite', acces: true, statut: 'active', droits: { numerosVrm: true, plateformes: ['vinted'] } },
  pro: { ok: true, obligatoire: true, plan: 'pro', acces: true, statut: 'active', droits: { numerosVrm: true, plateformes: ['vinted'] } },
  starter: { ok: true, obligatoire: true, plan: 'extension', acces: true, statut: 'active', droits: { numerosVrm: false, plateformes: ['vinted'] } },
};
(async () => {
  let offre = OFFRES.illimite;
  const COMPTES = { [UID]: { login: 'banc_imprimer', annonces: [], ventes: [] } };
  const M = monde({ tls: certificat(TMP), port: PORT, dist: TMP, comptes: COMPTES, journal: [], bearer: true });
  M.USERS.set(U.email, U); await M.ecouter();
  M.st.compte = (req, res, url, corps, o) => { if (url.searchParams.get('mode') !== 'abonnement') return false; if (offre) o.rep(res, 200, offre); else o.rep(res, 500, { ok: false }); return true; };
  const A = M.st.tables.app_data, ligne = (id) => A.find((x) => x.id === id), poser = (id, data) => { const l = ligne(id); if (l) l.data = data; else A.push({ id, owner: U.id, data }); };
  const iso = (t) => new Date(t).toISOString(), T0 = Date.now();
  const pdfs = Object.values(await fabriquer()).map((x) => Buffer.from(x).toString('base64'));
  const ventes = Array.from({ length: N }, (_, i) => ({ transaction_id: Number(TX(i)), item_id: 5000 + i, title: `Article inventé ${i + 1}`, price: { amount: String(20 + i), currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(T0 - 86400000 - i * 60000) }));
  const fiches = (double) => Object.fromEntries(ventes.map((v, i) => [String(v.item_id), { numero: String(double && i === 1 ? 300 : 300 + i), accountId: UID, title: v.title, numberedAt: iso(T0 - 9e8) }]));
  const poserMain = (plus = {}) => poser('main', { capturedAt: iso(T0), vinted_annonce_numeros: fiches(plus.double), vrm_imprimante: 'normale', vrm_numero_ecrit: { actif: false }, ...(plus.tampons ? { vrm_tampons: plus.tampons } : {}) });
  poserMain();
  poser(`harvest_${UID}_orders_sold`, { capturedAt: iso(T0 - 60000), nItems: N, payload: { my_orders: ventes } });
  poser('vinted_item_details', Object.fromEntries(ventes.map((v, i) => [String(v.item_id), { title: v.title, description: `Très bon état, peu porté. Rangement K${i + 1}` }])));
  ventes.forEach((v, i) => { poser(`harvest_${UID}_txn_${v.transaction_id}`, { capturedAt: iso(T0 - 60000), payload: { transaction: { id: v.transaction_id, item_id: v.item_id, item_title: v.title, status: 230, transaction_user_status: 'needs_action' } } }); poser(`email_bord_${v.transaction_id}`, { uid: UID, transaction: v.transaction_id, capturedAt: iso(T0), receivedAt: iso(T0), filename: 'bordereau.pdf', pdfB64: i === N - 1 ? Buffer.from('%PDF-1.4\n' + 'abime '.repeat(900)).toString('base64') : pdfs[i % pdfs.length] }); });
  M.st.tables.vinted_accounts.push({ id: 1, owner: U.id, vinted_user_id: UID, login: 'banc_imprimer', domain: 'www.vinted.fr' });
  const EXT = path.join(TMP, 'ext'); fs.cpSync(EXT0, EXT, { recursive: true });
  for (const f of fs.readdirSync(EXT)) if (/^vrm-.*\.js$/.test(f)) { const p = path.join(EXT, f), s = fs.readFileSync(p, 'utf8'); if (s.includes("mode: 'closed'")) fs.writeFileSync(p, s.replaceAll("mode: 'closed'", "mode: 'open'")); }   // lisible par le banc
  const ID = extId(EXT);
  const ctx = await pw.chromium.launchPersistentContext(path.join(TMP, 'p'), { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1512, height: 900 }, locale: 'fr-FR',
    args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ')}`, '--use-angle=swiftshader', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=3', '--lang=fr-FR', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  // L'impression du navigateur est comptée (le panneau du système n'existe pas ici) ; `cache` : la page se croit cachée, comme un vrai onglet derrière.

  await ctx.addInitScript(() => { window.__imprime = 0; try { window.print = () => { window.__imprime++; }; } catch (_) {} if (location.protocol === 'chrome-extension:' && sessionStorage.getItem('__lent') === '1') { const f = chrome.runtime.sendMessage.bind(chrome.runtime); let n = 0; chrome.runtime.sendMessage = (m, cb) => { const k = m && m.quoi === 'pdf' ? 900 * ++n : 0; setTimeout(() => f(m, cb), k); }; } if (location.protocol === 'chrome-extension:' && sessionStorage.getItem('__cache') === '1') { Object.defineProperty(document, 'hidden', { get: () => true }); Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' }); window.requestAnimationFrame = () => 0; } });
  const sw = async (ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${ID}/`)).reverse()) if (await Promise.race([s.evaluate(() => typeof loadSession === 'function').catch(() => false), attendre(2500).then(() => false)])) return s; await attendre(200); } return null; };
  const dansSW = async (fn, a) => { const s = await sw(); return s ? s.evaluate(fn, a).catch((e) => ({ erreur: String(e.message || e).slice(0, 300) })) : { erreur: 'pas de worker' }; };
  const erreurs = [];
  let pg = null;
  const etiquette = (x) => { offre = x; return dansSW(async () => { await chrome.storage.local.remove(OFFRE_CLE); }); };
  // Le panneau ouvert sur « Ventes », par de vrais touchers.
  const R = (fn, a) => pg.evaluate(fn, a);
  const clic = (sel) => R((s) => { const h = document.getElementById('vrm-badge'), b = h && h.shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel);
  const jusqua = async (fn, ms = 30000) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await Promise.resolve(fn()).catch(() => null); if (v) return v; await attendre(200); } return v; };
  const ouvrirVentes = async () => {
    await pg.goto('https://www.vinted.fr/'); await pg.bringToFront();
    await jusqua(() => R(() => { const h = document.getElementById('vrm-badge'); return !!(h && h.shadowRoot && h.shadowRoot.querySelector('.btn')); })); await attendre(1500);
    const vu = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return [...r.querySelectorAll('[data-onglet-b="ventes"]')].some((x) => x.getClientRects().length); });   // le panneau se rouvre parfois seul : jamais refermé par le banc
    for (let i = 0; i < 4 && !(await vu()); i++) { await clic('.btn'); await attendre(1200); }
    await jusqua(() => clic('[data-onglet-b="ventes"]'), 15000);
    return jusqua(() => R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ven-sel]').length), 30000);
  };
  const cocher = (l) => R((ids) => { const r = document.getElementById('vrm-badge').shadowRoot; let n = 0; for (const k of ids) { const c = r.querySelector(`[data-ven-sel="${k}"]`); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); n++; } } return n; }, l);
  // « Imprimer » ⇒ l'onglet qui s'ouvre. Rend la page et le déroulé relevé toutes les 15 ms.
  const ouvrirOnglet = async (geste, ms = 15000) => { const p = ctx.waitForEvent('page', { timeout: ms }).catch(() => null); await geste(); const o = await p; if (o) { await o.waitForURL(/imprimer\.html|^blob:/, { timeout: 6000, waitUntil: 'commit' }).catch(() => {}); o.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200))); o.on('console', (m) => { if (m.type() === 'error' && /Content Security|Refused/.test(m.text())) erreurs.push(m.text().slice(0, 200)); }); } return o; };
  const suivre = async (o, ms = 60000) => { const vus = []; let fin = null; const t0 = Date.now(); while (Date.now() - t0 < ms) { const e = await o.evaluate(() => { const a = document.querySelector('[data-attente]'), q = (s) => document.querySelector(s); return { a: a && a.getAttribute('data-phase') + ':' + a.getAttribute('data-fait') + ':' + a.querySelectorAll('.vrm-apx-tampon').length, pret: q('[data-pret]') && Number(q('[data-pret]').getAttribute('data-pret')), question: q('[data-question]') && q('[data-question]').getAttribute('data-question'), arret: q('[data-arret]') && q('[data-arret]').getAttribute('data-arret'), rien: !!q('[data-rien]') }; }).catch(() => null); if (e && e.a && vus[vus.length - 1] !== e.a) vus.push(e.a); if (e && (e.pret || e.question || e.arret || e.rien)) { fin = e; break; } await attendre(15); } return { vus, fin, url: o.url() }; };
  // Le vrai fichier : ses pages et ce qui est écrit dessus (pdf.js du paquet, la copie de la page).
  const lirePdf = (o) => o.evaluate(async () => { const f = document.querySelector('[data-pdf]'), b = await (await fetch(f.src.split('#')[0])).arrayBuffer(), d = await pdfjsLib.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise, l = []; for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i); l.push((await p.getTextContent()).items.map((x) => x.str).join(' ')); } return l; }).catch((e) => String(e));
  const porte = (l, t) => Array.isArray(l) && l.some((x) => x.replace(/\s+/g, ' ').includes(t));
  const cap = async (o, n) => { if (!SORTIE) return; for (const [w, h] of [[1512, 900], [390, 844]]) { await o.setViewportSize({ width: w, height: h }); await attendre(500); await o.screenshot({ path: path.join(SORTIE, `${n}-${w}.png`) }).catch(() => {}); } await o.setViewportSize({ width: 1512, height: 900 }); };
  const imprimer = async (txs) => { const nc = await cocher(txs); await attendre(300); if (process.env.VOIR) { console.log('   coché', nc, JSON.stringify(await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, b = r.querySelector('[data-ven-imprimer]'); return { b: b && b.outerHTML.slice(0, 300), coches: r.querySelectorAll('[data-ven-sel]:checked').length, etat: (r.querySelector('[data-imp-etat]') || {}).textContent, l: (r.querySelector('[data-vente]') || {}).innerText }; }))); if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, 'panneau-coche.png') }); } return ouvrirOnglet(() => clic('[data-ven-imprimer]')); };
  const essai = async (k, fn) => { if (!veut(k)) return; try { await fn(); } catch (e) { dit(false, `${k} a levé`, String(e && e.stack || e)); } for (const p of ctx.pages()) if (p !== pg) await p.close().catch(() => {}); };
  try {
    dit(!!(await sw()), `le worker démarre · ${JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version}`);
    const s = M.ouvrir(U);
    await dansSW(async (x) => { await chrome.storage.local.set({ vrmSession: x, vrmAccordJetons: { choix: 'oui', at: Date.now() }, vrmChoixComptes: { 401: { choix: 'oui', login: 'banc_imprimer', at: Date.now() } } }); }, { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: U.id, email: U.email });
    await ctx.addCookies([{ name: 'access_token_web', value: jetonVinted(UID) + String(Date.now()), domain: 'www.vinted.fr', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
    pg = ctx.pages()[0] || await ctx.newPage(); pg.on('pageerror', (e) => { if (process.env.VOIR) console.log('   page', String(e).slice(0, 300)); });
    await pg.goto('https://www.vinted.fr/'); await attendre(4000);

    await essai('A', async () => {
      const n = await ouvrirVentes(); dit(n >= 2, `A0 le panneau montre les ventes (${n})`);
      if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, 'panneau-ventes.png') });
      const o = await imprimer([TX(0), TX(1)]); dit(!!o && /^chrome-extension:\/\/[a-z]+\/imprimer\.html/.test(o.url()), 'A1 l’onglet ouvert est la page d’impression de VRM, jamais about:blank', o && o.url());
      if (!o) return;
      const r = await suivre(o, 30000);
      dit(r.vus.some((x) => /^lecture:/.test(x)) && r.vus.some((x) => /^(tampon|fin):[1-9]\d*:[1-9]/.test(x)), `A2 le déroulé se voit : ${r.vus.join(' → ')}`, r);
      dit(r.fin && r.fin.pret === 2, 'A3 deux bordereaux prêts, sans question', r.fin); if (!r.fin || !r.fin.pret) return;
      const t = await lirePdf(o); dit(porte(t, '300') && porte(t, '301'), `A4 dans le PDF (${t.length} p.) : le N° 300 et le N° 301`, t);
      await jusqua(() => o.evaluate(() => [...document.querySelectorAll('.vrm-impr-vignette-cadre')].every((x) => x.getAttribute('data-etat') === 'pret'))); await cap(o, 'pret');
      dit(await o.evaluate(() => [...document.querySelectorAll('.vrm-impr-vignette-cadre')].every((x) => x.getAttribute('data-etat') === 'pret') && document.documentElement.scrollWidth <= innerWidth), 'A5 chaque bordereau a son image, rien ne déborde');
      const imp = () => o.evaluate(() => { const f = document.querySelector('[data-pdf]'); try { f.contentWindow.print = () => { window.__imprime++; }; } catch (_) {} return window.__imprime; });
      await imp(); await o.click('[data-imprimer]'); await attendre(600);
      const fait = await o.evaluate(() => ({ n: window.__imprime, apres: document.querySelector('[data-apres]').getAttribute('data-apres') }));
      dit(fait.n === 1 && fait.apres === 'question', 'A6 « Imprimer » lance l’impression une fois, puis « Tout est sorti ? »', fait); await cap(o, 'apres');
      await o.click('[data-manquent]'); await o.click(`[data-vignette="${TX(1)}"]`); await o.click('[data-reimprimer]'); await attendre(1500);
      const t2 = await lirePdf(o); dit(porte(t2, '301') && !porte(t2, '300'), 'A7 « Il en manque » : seul le N° 301 repart', t2);
      const note = await dansSW(async () => JSON.stringify(await chrome.storage.local.get(null))); dit(String(note).includes(TX(0)), 'A8 les bordereaux imprimés sont notés');
      const sel = await R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ven-sel]:checked').length); dit(sel === 0, 'A9 la sélection du panneau est vidée', sel);
    });
    await essai('T', async () => {   // l'état de Julien : le choix déjà fait (« le titre »), deux bordereaux
      poserMain({ tampons: { v: 1, a4: { num: true, titre: true }, th: { num: true, titre: true }, place: 'auto', texte: 'M', types: {}, formes: {}, etiquetage: { vu: true, mots: 3, regle: 'titre', prefixe: '' } } }); await ouvrirVentes();
      const o = await imprimer([TX(0), TX(1)]); await attendre(300); dit(!!o && /imprimer\.html/.test(o.url()), 'T choix déjà fait : la page de VRM tout de suite, pas une page blanche', o && o.url()); poserMain();
    });
    await essai('B', async () => { await ouvrirVentes(); const o = await imprimer([TX(2)]); const r = o && await suivre(o, 30000); dit(r && r.fin && r.fin.pret === 1 && porte(await lirePdf(o), '302'), 'B 1 bordereau : le N° 302', r); });
    await essai('C', async () => { await ouvrirVentes(); const t0 = Date.now(); const o = await imprimer(Array.from({ length: 20 }, (_, i) => TX(i))); const r = o && await suivre(o, 120000), t = r && r.fin && r.fin.pret ? await lirePdf(o) : []; dit(r && r.fin && r.fin.pret === 20 && Array.from({ length: 20 }, (_, i) => porte(t, String(300 + i))).every(Boolean), `C 20 bordereaux d’un coup, chacun son N° (${t.length} p., ${((Date.now() - t0) / 1000).toFixed(1)} s)`, r && r.fin); if (o) await cap(o, 'vingt'); });
    await essai('D', async () => {
      await ouvrirVentes(); const o = await imprimer([TX(0), TX(1)]); if (!o) return dit(false, 'D pas d’onglet'); await suivre(o, 30000);
      await o.evaluate(() => sessionStorage.setItem('__cache', '1')); await o.reload(); const r = await suivre(o, 30000);
      dit(await o.evaluate(() => document.hidden) && r.fin && r.fin.pret === 2 && porte(await lirePdf(o), '301'), 'D page cachée pendant le travail, rechargée : le PDF se prépare quand même', r);
    });
    await essai('L', async () => {   // les PDF arrivent un par un : ce qu'il voit pendant ce temps
      await ouvrirVentes(); const o = await imprimer(Array.from({ length: 10 }, (_, i) => TX(i))); if (!o) return dit(false, 'L pas d’onglet'); await suivre(o, 60000);
      await o.evaluate(() => sessionStorage.setItem('__lent', '1')); await o.reload(); await jusqua(() => o.evaluate(() => document.querySelectorAll('[data-carte][data-etat="lu"]').length >= 4)); await cap(o, 'deroule'); if (SORTIE) { await o.emulateMedia({ colorScheme: 'dark' }); await cap(o, 'deroule-sombre'); await o.emulateMedia({ colorScheme: 'light' }); }
      const r = await suivre(o, 60000); dit(r.fin && r.fin.pret === 10 && r.vus.filter((x) => /^lecture:/.test(x)).length >= 3, `L le déroulé avance bordereau par bordereau : ${r.vus.join(' → ')}`, r);
    });
    await essai('E', async () => {
      await ouvrirVentes(); const o = await imprimer([TX(0), TX(N - 1), TX(1)]); const r = o && await suivre(o, 30000); const m = o && await o.evaluate(() => [...document.querySelectorAll('[data-manque-tx]')].map((x) => [x.getAttribute('data-manque-tx'), x.getAttribute('data-raison'), x.innerText]));
      dit(r && r.fin && r.fin.pret === 2 && m.length === 1 && m[0][0] === TX(N - 1) && m[0][1] === 'illisible' && /Article inventé 21/.test(m[0][2]), 'E un bordereau illisible est nommé, les 2 autres s’impriment', { f: r && r.fin, m }); if (o) await cap(o, 'absent');
    });
    await essai('F', async () => {
      poserMain(); await etiquette(OFFRES.starter); await ouvrirVentes();
      const avant = ctx.pages().length; await cocher([TX(0), TX(1)]); await attendre(300); await clic('[data-ven-imprimer]');
      const q = await jusqua(() => R(() => { const r = document.getElementById('vrm-badge').shadowRoot, l = [...r.querySelectorAll('input[name="etq9"],[data-etq-choix]')].filter((x) => x.getClientRects().length || x.closest('label')); return l.length ? { ordre: l.map((x) => x.value || x.getAttribute('data-etq-choix')), texte: l.map((x) => (x.closest('li,label') || x).innerText).join(' | ') } : null; }), 12000);
      dit(!!q && ctx.pages().length === avant, 'F1 9,99 € : la question d’abord, aucun onglet', q); if (!q) return; if (SORTIE) await pg.screenshot({ path: path.join(SORTIE, 'question-999.png') });
      dit(q.ordre[0] === 'titre' && q.ordre[1] === 'mots_desc' && /dernier mot de la description/i.test(q.texte), 'F2 « le titre », puis « le dernier mot de la description »', q);
      await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, x = r.querySelector('input[name="etq9"][value="mots_desc"],[data-etq-choix="mots_desc"]'); x.click(); }); await attendre(400);
      const o = await ouvrirOnglet(() => R(() => { const r = document.getElementById('vrm-badge').shadowRoot, b = r.querySelector('[data-etq-valider],[data-etq-ok],[data-etq-poser]'); if (b) b.click(); }));
      const r = o && await suivre(o, 30000), t = r && r.fin && r.fin.pret ? await lirePdf(o) : null;
      dit(r && r.fin && r.fin.pret === 2 && porte(t, 'K1') && porte(t, 'K2') && !porte(t, 'N° 300'), 'F3 sa règle est dans le PDF (K1, K2), jamais le N° de VRM', { f: r && r.fin, t });
      const rg = A.filter((x) => JSON.stringify(x.data || {}).includes('"vu":true')).map((x) => x.id); dit(rg.length > 0, `F4 le choix est rangé dans la base (${rg.join(', ')})`, rg);
      if (o) await o.close(); await ouvrirVentes(); const o2 = await imprimer([TX(2)]), r2 = o2 && await suivre(o2, 30000); dit(r2 && r2.fin && r2.fin.pret === 1 && porte(await lirePdf(o2), 'K3'), 'F5 la fois d’après : aucune question, K3 écrit', r2);
      await etiquette(OFFRES.pro); await ouvrirVentes(); const o3 = await imprimer([TX(3)]), r3 = o3 && await suivre(o3, 30000); dit(r3 && r3.fin && r3.fin.pret === 1 && porte(await lirePdf(o3), '303'), 'F6 passé à 19,99 € : le N° de VRM, sans question', r3);
      await etiquette(OFFRES.illimite); poserMain();
    });
    await essai('G', async () => {
      poserMain({ double: true }); await ouvrirVentes(); const o = await imprimer([TX(0), TX(1)]); const r = o && await suivre(o, 30000); dit(r && r.fin && r.fin.question === 'doubles', 'G1 deux articles sous le N° 300 : la question avant tout', r); if (o && r.fin && r.fin.question) { await cap(o, 'question-double'); await o.click('[data-non]'); dit((await suivre(o, 5000)).fin.arret === 'annulee' && !(await o.$('[data-pdf]')), 'G2 « Annuler » : rien n’est préparé'); await o.click('[data-reprendre]'); await suivre(o, 20000); await o.click('[data-oui]'); let f = null; for (let i = 0; i < 4; i++) { f = (await suivre(o, 20000)).fin; if (f && f.question) await o.click('[data-oui]'); else break; } dit(f && f.pret === 2, 'G3 « Imprimer quand même » : les deux sortent', f); }
      poserMain();
    });
    await essai('H', async () => {
      for (let i = A.length - 1; i >= 0; i--) if (A[i].id !== 'main' && JSON.stringify(A[i].data || {}).includes('"vu":true')) A.splice(i, 1);   // jamais choisi
      poserMain(); await etiquette(null); await ouvrirVentes(); await cocher([TX(0)]); await attendre(300); const o = await ouvrirOnglet(() => clic('[data-ven-imprimer]')); const r = o && await suivre(o, 30000), t = r && r.fin && r.fin.pret ? await lirePdf(o) : null, note = o && await o.evaluate(() => [...document.querySelectorAll('[data-note]')].map((x) => x.textContent));
      if (process.env.VOIR) console.log('   ', JSON.stringify(await dansSW(async () => { const x = await etiquetteContexte(); return { l: x.offreLue, c: x.choix, v: x.vu, p: x.vrmPermis, o: await offrePanneau() }; })).slice(0, 500));
      dit(r && r.fin && r.fin.pret === 1 && !porte(t, 'N° 300') && note.length > 0, 'H offre pas lue : jamais le N°, et c’est dit', { note, t: porte(t, 'N° 300'), titre: porte(t, 'Article inventé 1'), f: r && r.fin }); await etiquette(OFFRES.illimite);
    });
    dit(!erreurs.length, 'Z aucune erreur dans la page d’impression', erreurs);
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await Promise.race([ctx.close().catch(() => {}), attendre(8000)]);
  console.log(`\n${ko ? '❌' : '✅'} ext-imprimer-page : ${ok} verts, ${ko} rouges`);
  try { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5 }); } catch (_) {}
  process.exit(ko ? 1 : 0);
})();
