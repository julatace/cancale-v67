#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « ÇA NE CAPTE PAS MES ANNONCES, ET VINTED MODÈRE LE COMPTE » (Julien, iPhone,
//  Orion, ext. 5.676, 17 déc. 2026) — le robot : « Vinted a modéré ce compte :
//  regarde », le petit panneau : « Mis à jour à 20:49 — annonces · 20 ventes ».
//
//  MESURÉ avant de coder (lecture seule : la ligne `ext_appareil_…` de SON
//  iPhone, diagnostic du jour) : `lecture_relais_pret` 8 — la page répondait —,
//  mais `lecture_profil_echec_relais` 3, `lecture_dressing_echec_0_relais` 3,
//  `lecture_commandes_essai_sold_0`, `…_nouvelle_ratee_sold_0` : CHAQUE requête
//  de la lecture par le relais rendait « rien » (statut 0). Les 20 ventes
//  venaient de la capture en passant. Ni la modération (elle n'arrête aucune
//  lecture), ni le budget (aucun `moisson_plafond_heure` ce jour-là).
//  Cause trouvée dans le code : par le relais, `x-csrf-token` était celui du FOND
//  (il peut dater d'une session d'avant ; 403 ACCESS_DENIED mesuré le 8 déc.),
//  jamais celui que la page tient (la fonction injectée sur Chrome le lit, 5.583 ;
//  le relais d'Orion non). Un refus de Vinted arrêtait la série (`frein`) et la
//  requête suivante notait… statut 0 : le refus se lisait « page muette ».
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`, paquet Orion) ET le vrai
//  `inject.js` dans un vrai Chromium (la page vinted.fr servie au banc) :
//   R. le relais : la page tient un jeton neuf, le fond un vieux ; Vinted refuse
//      (403) tout autre jeton que celui de la page ⇒ le dressing est LU par le
//      relais, rangé, et le petit panneau dit le nombre d'annonces ;
//      un refus de Vinted se note avec SON statut (`…_echec_403_relais`), jamais 0 ;
//   M. un arrêt « moderation » et des faits « moderation » rangés par une version
//      d'avant ⇒ jamais lus : « Maintenant », « à dire », la liste, la présence ;
//      retirés du stockage au démarrage ;
//   T. la phrase du robot n'est jamais coupée (« regarde » sans rien après).
//  Usage : node scripts/audit-orion-relais-moderation.cjs [--src background.js] [--inject inject.js]
//  Les données sont inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? path.resolve(process.argv[i + 1]) : d; };
const SRC = arg('--src', path.join(RACINE, 'vinted-sync-extension', 'background.js'));
const INJECT = arg('--inject', path.join(path.dirname(SRC), 'inject.js'));
console.log(`fond : ${path.relative(process.cwd(), SRC) || SRC}\npage : ${path.relative(process.cwd(), INJECT) || INJECT}`);

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { ko++; console.log(`  ❌ ${nom} — a levé : ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')}`); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const UID = '111', PID = 5;
const JETON_PAGE = 'JetonDeLaPageNeuf_0123456789abcdef', JETON_VIEUX = 'JetonDuFondPerime_fedcba9876543210';
const VIEUX = new Date(Date.now() - 9 * 864e5).toISOString();
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, brand_title: 'Marque', size_title: '42', user_id: PID,
  is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }], photo: { url: 'https://images1.vinted.net/t/x/f800/' + id } });
const ANNONCES = Array.from({ length: 59 }, (_, i) => article(4000 + i));
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];

function monter({ lignes = {}, store = {} } = {}) {
  const t = Date.now();
  const base = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
    ...lignes,
  };
  const st = Object.assign({ vrmMinuteries: Object.fromEntries(['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'].map((k) => [k, t])) }, store);
  const f = faireFond({ src: SRC, lignes: base, store: st, retirer: ORION, globales: { __vrmOrionCompat: true }, vinted: () => ({ status: 404, body: {} }) });
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 4000 : (ms || 0) >= 3000 ? 40 : Math.min(ms || 0, 2));
  return f;
}
const enCtx = (f, code) => vm.runInContext(code, f.ctx);

// ── La « page » vinted.fr : un vrai Chromium, le vrai inject.js, Vinted servi au banc ──
async function ouvrirPage() {
  let pw; try { pw = require(path.join(RACINE, 'node_modules', 'playwright')); } catch (_) { pw = require('/home/user/cancale-v67/node_modules/playwright'); }
  const exe = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
  const nav = await pw.chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await nav.newPage();
  const vus = [];
  const etat = { sansMeta: false };
  // Aucun banc ne joint Internet (garde réseau de la CI) : tout ce qui n'est pas la page servie ci-dessous
  // (ex. `api.vinted.fr/escrow-orders/…`, la liste des commandes lue sur l'hôte de l'API) est coupé ici.
  // Enregistrée AVANT la route de la page : Playwright essaie la DERNIÈRE route en premier (§6.6).
  await page.route('**/*', (r) => r.abort('blockedbyclient'));
  await page.route('https://www.vinted.fr/**', (r) => {
    const u = r.request().url(), h = r.request().headers();
    if (!/\/api\//.test(u)) return r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html><head>${etat.sansMeta ? '' : `<meta name="csrf-token" content="${JETON_PAGE}">`}</head><body>Vinted (banc)</body></html>` });
    vus.push({ u, jeton: h['x-csrf-token'] || '' });
    if ((h['x-csrf-token'] || '') !== JETON_PAGE) return r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ code: 106, message: 'ACCESS_DENIED' }) });
    if (/\/users\/current/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { id: PID, login: 'compte_banc' } }) });
    const w = /\/wardrobe\/\d+\/items\?page=(\d+)/.exec(u);
    if (w) { const n = Number(w[1]), per = 48; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: ANNONCES.slice((n - 1) * per, n * per), pagination: { current_page: n, per_page: per, total_pages: Math.ceil(ANNONCES.length / per), total_entries: ANNONCES.length }, code: 0 }) }); }
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  // Le canal privé : le premier port remis par inject.js (le rôle de content.js).
  await page.addInitScript(`window.addEventListener('message',e=>{const d=e.data;if(d&&d.__tag==='CANCALE_VINTED_CANAL'&&e.ports&&e.ports[0]&&!window.__port){window.__port=e.ports[0];window.__attente=new Map();window.__port.onmessage=m=>{const x=m.data;if(x&&x.__tag==='CANCALE_VINTED_REP'){const f=window.__attente.get(x.id);if(f){window.__attente.delete(x.id);f(x);}}};}});`);
  await page.addInitScript({ content: fs.readFileSync(INJECT, 'utf8') });
  await page.goto('https://www.vinted.fr/member/5');
  await page.waitForFunction(() => !!window.__port, null, { timeout: 10000 });
  // fond → page (content.js) → inject.js → fetch de la page → retour.
  const relayer = (req) => page.evaluate((m) => new Promise((res) => {
    const t = setTimeout(() => { window.__attente.delete(m.id); res({ id: m.id, tab: m.tab, delai: true }); }, 8000);
    window.__attente.set(m.id, (x) => { clearTimeout(t); res({ id: m.id, tab: m.tab, status: x.status, ok: x.ok, json: x.json, origine: x.origine }); });
    window.__port.postMessage({ __tag: 'CANCALE_VINTED_REQ', id: m.id, p: m.p, h: m.h });
  }), req);
  const recharger = async (sansMeta) => { etat.sansMeta = !!sansMeta; await page.goto('https://www.vinted.fr/member/5'); await page.waitForFunction(() => !!window.__port, null, { timeout: 10000 }); };
  return { nav, page, vus, relayer, recharger };
}
function brancherRelais(f, relayer) {
  f.ctx.chrome.tabs.sendMessage = (id, m, cb) => {
    if (m && m.vrm === 'canalEtat') { if (cb) cb({ canal: true, douteux: false, visible: true }); return; }
    if (m && m.vrm === 'fetchPage') { relayer(m).then((o) => { if (cb) cb(o); }, () => { if (cb) cb(null); }); return; }
    if (typeof cb === 'function') cb();
  };
}
const idsRanges = (f) => (((f.lignes[`harvest_${UID}_listings`] || {}).payload || {}).items || []).map((x) => String(x.id));

(async () => {
  let P = null;
  try { P = await ouvrirPage(); } catch (e) { console.log('  ❌ la page de banc (Chromium) n’a pas pu s’ouvrir — ' + String(e).slice(0, 200)); process.exit(1); }
  try {
    console.log('\nR · la lecture par le relais (Orion) : le jeton de la PAGE');
    await essaie('R', async () => {
      const f = monter({ lignes: { [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: 3, payload: { items: ANNONCES.slice(0, 3), pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: 3 } } } } });
      brancherRelais(f, P.relayer);
      enCtx(f, `lastCsrfByDomain['www.vinted.fr'] = ${JSON.stringify(JETON_VIEUX)};`);
      P.vus.length = 0;
      await f.ctx.pageActiveFetch();
      await attendre(60);
      const wd = P.vus.filter((x) => /wardrobe/.test(x.u));
      dit(wd.length >= 1 && wd.every((x) => x.jeton === JETON_PAGE), 'R1 les requêtes du relais portent le jeton que la PAGE tient (jamais le vieux du fond)', JSON.stringify(P.vus.map((x) => [x.u.replace(/^https:\/\/www\.vinted\.fr/, ''), x.jeton.slice(0, 12)]).slice(0, 4)));
      dit(idsRanges(f).length === ANNONCES.length, `R2 le dressing est lu par le relais et rangé : ${ANNONCES.length} annonces`, `${idsRanges(f).length} rangées`);
      const mini = await f.ctx.miniEtat('https://www.vinted.fr/member/5', 7).catch((e) => ({ err: String(e) }));
      dit(mini && mini.n && mini.n.annonces === ANNONCES.length, `R3 le petit panneau dit « ${ANNONCES.length} annonces » (jamais « — »)`, JSON.stringify(mini));
      dit(!f.j.diags.some((d) => /^lecture_dressing_echec/.test(d)), 'R4 aucun échec du dressing noté', JSON.stringify(f.j.diags.filter((d) => /echec/.test(d))));
    });
    await essaie('R-refus', async () => {
      // La page n'a AUCUN jeton (ni meta, ni config, ni requête vue) : le fond a le sien (vieux) ⇒ Vinted refuse (403) ;
      // le refus est noté avec SON statut, jamais « 0 » (page muette).
      const f = monter();
      brancherRelais(f, P.relayer);
      enCtx(f, `lastCsrfByDomain['www.vinted.fr'] = ${JSON.stringify(JETON_VIEUX)};`);
      await P.recharger(true);   // une page neuve SANS jeton (ni meta, ni config, ni requête vue par inject.js)
      await f.ctx.pageActiveFetch();
      await attendre(60);
      await P.recharger(false);
      const d = f.j.diags.filter((x) => /^lecture_dressing_echec/.test(x));
      dit(d.length >= 1 && d.every((x) => /_403(_relais)?$/.test(x)), 'R5 un refus de Vinted se note avec SON statut (`…_403_relais`), jamais 0', JSON.stringify(d) + ' · ' + JSON.stringify(f.j.diags.slice(-25)) + ' · ' + JSON.stringify(P.vus.slice(-4)));
    });

    console.log('\nM · la modération d’une version d’avant n’est plus jamais redite');
    await essaie('M', async () => {
      const t = Date.now();
      const journal = [
        { id: 'jmod1', at: t - 30000, k: 'moderation', p: 'vinted', c: UID, v: {}, x: 1 },
        { id: 'jmod2', at: t - 3600e3, k: 'moderation', p: 'vinted', c: UID, v: {}, x: 1 },
        { id: 'jenv1', at: t - 60000, k: 'envoi', p: 'vinted', c: UID, v: { s: 'ventes', q: 20 }, x: 1 },
      ];
      const f = monter({ store: { vrmCaptcha: { [UID]: { depuis: t - 7200e3, statut: 0, quoi: 'moderation' } }, vrmRobotJournal: journal } });
      const r = await f.ctx.robotEtat('https://www.vinted.fr/member/111', 7, 'fr').catch((e) => ({ err: String(e) }));
      const touteLaReponse = JSON.stringify(r || {});
      dit(r && r.maintenant && r.maintenant.cle !== 'm_moderation', 'M1 « Maintenant » ne dit jamais m_moderation', r && r.maintenant && r.maintenant.cle);
      dit(r && Array.isArray(r.aDire) && !r.aDire.some((e) => e.k === 'moderation'), 'M2 aucun fait « moderation » d’avant n’est dit à voix haute (rejoué comme neuf)', JSON.stringify(r && r.aDire));
      dit(r && Array.isArray(r.journal) && !r.journal.some((e) => e.k === 'moderation') && r.journal.some((e) => e.k === 'envoi'), 'M3 la liste ne montre plus « Vinted a modéré ce compte » (le reste du journal reste)', JSON.stringify(r && r.journal));
      dit(!/mod[ée]r/i.test(touteLaReponse), 'M4 aucun texte de la réponse du robot ne parle de modération', touteLaReponse.match(/.{0,40}mod[ée]r.{0,40}/i));
      const pres = await f.ctx.robotPourPresence([{ site: 'vinted', id: UID, nom: 'compte_banc' }]).catch(() => null);
      dit(pres && Array.isArray(pres.j) && !pres.j.some((e) => e.k === 'moderation') && !JSON.stringify(pres).includes('m_moderation'), 'M5 la présence (l’app) ne reçoit ni le fait ni m_moderation', JSON.stringify(pres && pres.j));
      await attendre(60);
      const st = f.store;
      dit(!Object.values(st.vrmCaptcha || {}).some((e) => e && e.quoi === 'moderation'), 'M6 l’arrêt « moderation » est retiré du stockage au démarrage', JSON.stringify(st.vrmCaptcha));
      dit(Array.isArray(st.vrmRobotJournal) && !st.vrmRobotJournal.some((e) => e && e.k === 'moderation') && st.vrmRobotJournal.some((e) => e && e.k === 'envoi'), 'M7 les faits « moderation » sont retirés du journal rangé (les autres restent)', JSON.stringify((st.vrmRobotJournal || []).map((e) => e.k)));
    });

    console.log('\nT · la phrase du robot n’est jamais coupée');
    await essaie('T', async () => {
      const f = monter();
      for (const l of ['FR', 'EN', 'ES', 'IT', 'DE']) {
        const s = String(enCtx(f, `(GARDES_APP.RJ_${l} || {}).m_moderation || ''`));
        const apres = s.includes(':') ? s.split(':').pop().trim().split(/\s+/).filter(Boolean) : [];
        dit(apres.length >= 3, `T ${l} : « ${s} » dit QUOI regarder (jamais un verbe seul après « : »)`, s);
      }
    });
  } finally { try { await P.nav.close(); } catch (_) {} }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
