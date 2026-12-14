// Banc : « ENVOYER LA FACTURE À L'ACHETEUR ? » (11 déc., lot factures-pro-11dec) — le pop-up v4 des comptes Pro en
// « Me demander » : UNE vente · TROIS ventes (un seul pop-up, liste cochable) · « Ma facture » incomplète (rien ne part,
// ce qui manque, « Compléter ma facture ») · ÉCHEC (« Elle est gardée, numéro FA-… », « Réessayer »).
// Données INVENTÉES (dépôt public), aucune ligne en base réelle. Il juge la RÈGLE (data-*, appels à la route, écritures
// du registre `vrm_facture_demandes`), au téléphone (390 tactile) et sur ordinateur (1512), en clair ET en sombre :
// 44 px, aucun débordement, aucune erreur ; « Pas maintenant » ⇒ noté une fois, jamais redemandé.
// Lancer : npm run build && BANC_PORT=$((20000+RANDOM%20000)) node scripts/bancs/factures-pro-11dec.cjs
// Captures : SHOTS=<dossier> …   Un seul format : SEUL="390 clair"   Une scène : SCENES=une,echec
const path = require('path');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 11653);
const SHOTS = process.env.SHOTS || '';
const SEUL = process.env.SEUL || '';
const SCENES = (process.env.SCENES || 'une,trois,manque,echec').split(',');

const maintenant = new Date('2026-12-11T14:30:00.000Z');
const A = '111';
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'boutique_banc', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() }];
const cap = maintenant.toISOString();
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = ['900123450', '900123451', '900123452', '900123453', '900123454', '900123455', '900123456', '900123457', '900123458', '900123459'].find(luhn);
const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
const CFG = { nom: 'Boutique Banc', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', prefixe: 'FA', couleur: '#0071e3', email: 'boutique@banc.test', envoiPar: 'vrm', envoiAutoChoix: 'demander' };
const il = (h) => new Date(maintenant.getTime() - h * 3600e3);
const VENTES = [
  { tx: 8001, titre: 'Baskets du banc blanches', prix: 65, d: il(2), nom: 'Camille Inventée' },
  { tx: 8002, titre: 'Bottines du banc', prix: 80, d: il(5), nom: 'Dominique Fictif' },
  { tx: 8003, titre: 'Mocassins du banc', prix: 42.5, d: il(9), nom: 'Alex Imaginaire' },
];
const commande = (v) => ({ transaction_id: v.tx, conversation_id: 50000 + v.tx, title: v.titre, price: { amount: String(v.prix), currency_code: 'EUR' }, status: 'Commande payée', transaction_user_status: 'needs_action', date: v.d.toISOString(), photo: { url: `https://images1.vinted.net/t/b${v.tx}/f800/${v.tx}.jpeg?s=x` } });
const mail = (v) => ({ id: 'email_sale_tx' + v.tx, data: { type: 'vente', pro: true, transaction: String(v.tx), nomComplet: v.nom, adresse: "12 rue du Banc d'Essai, Rennes, 35000, France / France", email: `${v.nom.split(' ')[0].toLowerCase()}.banc@exemple.test`, designation: v.titre, prix: v.prix.toFixed(2), account: 'boutique_banc', uid: A, expediteur: 'authentifie', adresseReception: 'pro@vrm.test', receivedAt: new Date(v.d.getTime() + 60e3).toISOString() } });
let scene = { n: 1, cfg: CFG, echec: false };
let demandes = null;       // la ligne `vrm_facture_demandes` (null = absente)
let ecritures = [];
let requetesApi = [];
const lignes = () => {
  const vs = VENTES.slice(0, scene.n);
  return [
    { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: vs.map(commande) } } },
    { id: `harvest_${A}_profile`, data: { uid: A, capturedAt: cap, payload: { user: { id: Number(A), login: 'boutique_banc', business: true, business_account_id: 4242 } } } },
    ...vs.map(mail),
    { id: 'vrm_pro_facture', data: scene.cfg },
    ...(demandes ? [{ id: 'vrm_facture_demandes', data: demandes }] : []),
  ];
};
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = cap; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const ouvrir = async (b, vp, sombre) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && /Demande|facture/i.test(m.text())) errs.push(m.text()); });
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript(([s]) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', '1'); } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/[^/]*vinted\.net\//i, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#ccc"/></svg>' }));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1|[^/]*vinted\.net)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') {
      const corps = route.request().postData() || '';
      ecritures.push({ url: u, methode: route.request().method(), corps });
      if (/vrm_facture_demandes/.test(u) || /vrm_facture_demandes/.test(corps)) {
        try { const j = JSON.parse(corps); const d = Array.isArray(j) ? (j[0] && j[0].data) : j.data; if (d) demandes = d; } catch (_) {}
      }
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpsEcrit(route.request()) });
    }
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const L = lignes();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    const egal = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=eq\.([^&]*)/g)];
    const nuls = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => egal.every(([, k, v]) => String(r.data[k]) === v) && nuls.every(([, k, non]) => (r.data[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(L.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(L.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(L.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  let num = 11;
  await pg.route('**/api/compte?mode=facture-pro', async (r) => {
    const q = r.request(); const corps = q.method() === 'POST' ? JSON.parse(q.postData() || '{}') : null;
    requetesApi.push(corps || { get: true });
    const rep = (code, x) => r.fulfill({ status: code, contentType: 'application/json', body: JSON.stringify(x) });
    if (!corps) return rep(200, { ok: true, coffre: true, boite: { etat: 'aucune' }, fournisseurs: {}, prochain: 12, vrm: { pret: true, manque: [], plafond: 50, aujourdhui: 0 }, auto: { at: null, pause: null, essais: [] } });
    if (corps.action === 'emettre') { num++; return rep(200, { ok: true, facture: { id: 'email_invoice_tx' + corps.tx, numero: `FA-2026-00${num}`, emise: true, emiseLe: maintenant.toISOString(), envois: [] } }); }
    if (corps.action === 'envoyer') {
      if (scene.echec) return rep(200, { ok: false, issue: 'refuse', envoi: { etat: 'refusee', message: 'Le serveur d’envoi a refusé le message (adresse injoignable).' }, facture: { numero: `FA-2026-00${num}` } });
      return rep(200, { ok: true, issue: 'envoye', envoi: { etat: 'envoyee', at: maintenant.toISOString(), via: 'vrm' } });
    }
    return rep(400, {});
  });
  await pg.route(/\/api\/(?!compte\?mode=facture-pro)/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
};
const mesurer = (pg, sel) => pg.evaluate((sel) => {
  const d = document.querySelector(sel); if (!d) return null;
  const vw = window.innerWidth;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const petites = [...d.querySelectorAll('button, input[type="checkbox"]')].filter(vis).map((e) => [e, e.getBoundingClientRect()]).filter(([e, r]) => (e.type === 'checkbox' ? Math.max(r.height, (e.closest('li') || e).getBoundingClientRect().height) : r.height) < 43.5).map(([e, r]) => `${Math.round(r.height)}px « ${(e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 24)} »`);
  const hors = [...d.querySelectorAll('*')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).map((e) => String(e.className || e.tagName).slice(0, 30));
  return { petites, hors: hors.slice(0, 5), deb: Math.max(document.documentElement.scrollWidth - vw, 0) };
}, sel);

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    const combos = [[{ width: 390, height: 844 }, false, '390 clair'], [{ width: 1512, height: 982 }, true, '1512 sombre'], [{ width: 390, height: 844 }, true, '390 sombre'], [{ width: 1512, height: 982 }, false, '1512 clair']].filter((c) => !SEUL || c[2] === SEUL);
    for (const [vp, sombre, nom] of combos) {
      const tel = vp.width < 600; const nf = nom.replace(/\s+/g, '-');
      const commun = async (pg, errs, quoi) => {
        const m = await mesurer(pg, '[data-fd-dialogue]');
        dit(m && m.deb <= 1 && !m.hors.length, `${quoi} : aucun débordement`, m && `${m.deb}px ${m.hors.join(' | ')}`);
        if (tel) dit(m && !m.petites.length, `${quoi} : cibles de 44 px`, m && m.petites.join(' | '));
        dit(!errs.length, `${quoi} : aucune erreur`, errs.join(' | ').slice(0, 200));
      };
      // ── UNE vente ───────────────────────────────────────────────────────
      if (SCENES.includes('une')) await essaie(`${nom} une`, async () => {
        console.log(`\n— ${nom} · une vente`);
        scene = { n: 1, cfg: CFG, echec: false }; demandes = null; ecritures = []; requetesApi = [];
        const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
        const dlg = pg.locator('[data-fd-dialogue="une"]');
        await dlg.waitFor({ timeout: 40000 });
        const etat = await dlg.evaluate((d) => ({ n: d.getAttribute('data-fd-n'), ventes: [...d.querySelectorAll('[data-fd-vente]')].map((x) => `${x.getAttribute('data-fd-vente')}:${x.getAttribute('data-fd-canal')}`), montant: (d.querySelector('[data-fd-montant]') || {}).textContent || '', cases: d.querySelectorAll('[data-fd-case]').length, voir: d.querySelectorAll('[data-fd-voir]').length, texte: d.innerText }));
        dit(etat.n === '1' && etat.ventes.join() === '8001:email' && /65,00/.test(etat.montant) && etat.cases === 0 && etat.voir === 1, '1. UNE vente : l’article, le montant, le canal (e-mail), « Voir la facture », aucune case', etat);
        dit(/camille\.banc@exemple\.test/.test(etat.texte), '1. le canal nomme l’adresse LUE dans l’e-mail de vente');
        dit(requetesApi.filter((x) => x.action).length === 0, '1. rien n’est parti avant SON geste');
        await commun(pg, errs, '1');
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `fd-une-${nf}.png`) });
        // Pas maintenant : noté une fois, la ligne « Factures à envoyer » reprendra.
        await pg.getByRole('button', { name: /Pas maintenant/ }).last().click();
        await pg.waitForTimeout(800);
        dit(await pg.locator('[data-fd-dialogue]').count() === 0 && demandes && demandes['8001'] && demandes['8001'].reponse === 'plus-tard', '1. « Pas maintenant » : fermé, noté au registre (une fois)', demandes);
        dit(requetesApi.filter((x) => x.action).length === 0, '1. … et rien n’est parti');
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await pg.waitForTimeout(9000);
        dit(await pg.locator('[data-fd-dialogue]').count() === 0, '1. réouverture : jamais redemandé');
        await ctx.close();
      });
      // ── TROIS ventes : UN pop-up groupé, cochable ────────────────────────
      if (SCENES.includes('trois')) await essaie(`${nom} trois`, async () => {
        console.log(`\n— ${nom} · trois ventes`);
        scene = { n: 3, cfg: CFG, echec: false }; demandes = null; ecritures = []; requetesApi = [];
        const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
        const dlg = pg.locator('[data-fd-dialogue="plusieurs"]');
        await dlg.waitFor({ timeout: 40000 });
        dit(await pg.locator('[data-fd-dialogue]').count() === 1 && await dlg.getAttribute('data-fd-n') === '3' && await dlg.locator('[data-fd-case]').count() === 3, '2. TROIS ventes : UN seul pop-up, trois cases cochées');
        await commun(pg, errs, '2');
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `fd-trois-${nf}.png`) });
        await dlg.locator('[data-fd-case="8002"]').click();
        dit(await dlg.locator('[data-fd-envoyer]').getAttribute('data-fd-envoyer') === '2', '2. une case décochée ⇒ « Envoyer les 2 »');
        await dlg.locator('[data-fd-envoyer]').click();
        await pg.waitForFunction(() => !document.querySelector('[data-fd-dialogue]'), null, { timeout: 15000 });
        const acts = requetesApi.filter((x) => x.action).map((x) => `${x.action}:${x.tx}`);
        dit(acts.join(',') === 'emettre:8001,envoyer:8001,emettre:8003,envoyer:8003', '2. seules les COCHÉES partent, une par une (8002 jamais)', acts.join(','));
        dit(requetesApi.filter((x) => x.action).every((x) => !('acheteur' in x) && !('email' in x)), '2. le navigateur n’envoie jamais d’acheteur (le serveur relit la preuve)');
        dit(demandes && demandes['8001'].reponse === 'envoyee' && demandes['8003'].reponse === 'envoyee' && demandes['8002'].reponse === 'plus-tard', '2. registre : 8001 et 8003 envoyées, 8002 « plus tard »', demandes);
        await ctx.close();
      });
      // ── « Ma facture » incomplète ────────────────────────────────────────
      if (SCENES.includes('manque')) await essaie(`${nom} manque`, async () => {
        console.log(`\n— ${nom} · « Ma facture » incomplète`);
        scene = { n: 1, cfg: { ...CFG, siret: '' }, echec: false }; demandes = null; ecritures = []; requetesApi = [];
        const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
        const dlg = pg.locator('[data-fd-dialogue="manque"]');
        await dlg.waitFor({ timeout: 40000 });
        dit(/siret/.test(await dlg.getAttribute('data-fd-manque') || '') && await dlg.locator('[data-fd-completer]').count() === 1 && await dlg.locator('[data-fd-envoyer]').count() === 0, '3. mentions incomplètes : ce qui manque (SIRET), « Compléter ma facture », AUCUN bouton d’envoi', await dlg.getAttribute('data-fd-manque'));
        await commun(pg, errs, '3');
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `fd-manque-${nf}.png`) });
        await dlg.locator('[data-fd-completer]').click();
        await pg.locator('[data-fp-feuille-fiche]').first().waitFor({ timeout: 10000 });
        dit(await pg.locator('[data-fd-dialogue]').count() === 0, '3. « Compléter ma facture » ouvre la fiche SEULE (pas d’empilement)');
        dit(requetesApi.filter((x) => x.action).length === 0, '3. rien n’est émis ni envoyé');
        await ctx.close();
      });
      // ── ÉCHEC d'envoi ────────────────────────────────────────────────────
      if (SCENES.includes('echec')) await essaie(`${nom} echec`, async () => {
        console.log(`\n— ${nom} · échec d’envoi`);
        scene = { n: 1, cfg: CFG, echec: true }; demandes = null; ecritures = []; requetesApi = [];
        const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
        const dlg = pg.locator('[data-fd-dialogue="une"]');
        await dlg.waitFor({ timeout: 40000 });
        await dlg.locator('[data-fd-envoyer]').click();
        const e = pg.locator('[data-fd-dialogue="echec"]');
        await e.waitFor({ timeout: 15000 });
        const t = await e.innerText();
        dit(await e.locator('[data-fd-echec="8001"]').getAttribute('data-fd-numero') === 'FA-2026-0012' && /gardée/i.test(t) && /FA-2026-0012/.test(t), '4. échec : « Elle est gardée, numéro FA-2026-0012 »', t.replace(/\s+/g, ' ').slice(0, 200));
        dit(!/envoyée\b/i.test(t.replace(/n.est pas partie|pas envoyée/gi, '')), '4. jamais « envoyée » sans la réponse du serveur d’envoi');
        dit(await e.locator('[data-fd-reessayer]').count() === 1, '4. « Réessayer »');
        await commun(pg, errs, '4');
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `fd-echec-${nf}.png`) });
        const n0 = requetesApi.filter((x) => x.action).length;
        await e.locator('[data-fd-reessayer]').click();
        await pg.waitForTimeout(1500);
        const apres = requetesApi.filter((x) => x.action).slice(n0).map((x) => `${x.action}:${x.tx}`);
        dit(apres.join(',') === 'envoyer:8001', '4. « Réessayer » renvoie la MÊME facture (aucun nouveau numéro)', apres.join(','));
        await ctx.close();
      });
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} factures-pro-11dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
