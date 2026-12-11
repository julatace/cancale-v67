// Banc : eBay — paiements en attente, acheteurs qui reviennent, lien fournitures (9 déc. 2026, lot
// ebay-paiements-fideles ; règles : api/_lib/ebay-paiements.js, api/_lib/ebay-crm-regle.js ; audit :
// scripts/audit-ebay-paiements-fideles.cjs). Rendu réel (dist/), FAUX eBay (/api/ebay rend la forme de
// la route), données INVENTÉES. 390 px tactile et 1512 px, CLAIR et SOMBRE ; captures
// scripts/bancs/captures/ebay-paiements-*.png (à REGARDER, §6.2).
//   BANC_PORT=… node scripts/bancs/ebay-paiements-fideles.cjs
// On exige :
//   P. Argent · eBay : « Paiements en attente » — retenu 25,00 €, la raison d'eBay mot pour mot, la date de
//      libération LUE (sinon « non donnée »), le prochain versement daté, les derniers arrivés ; la GBP à part ;
//      la couverture dite ;
//   K. une lecture ratée : « — » (jamais 0) et « Réessayer » ; le toucher relit et l'écran se remplit ;
//   C. Clients · eBay : l'acheteur à 3 achats porte « Revient », son nombre et ses dates ; un acheteur à un
//      achat ne le porte pas ; sa fiche dit « Acheteur qui revient » et « Information seule » ; aucune
//      écriture n'est partie (aucune action `crm*` d'écriture) ;
//   F. Tableau · eBay : « Fournitures d'envoi », un LIEN externe vers eBay (nouvel onglet), aucun appel ;
//   V. 390 : aucun défilement horizontal, cibles ≥ 44 px ; 1512 : rien ne déborde ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const CAPT = path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7961;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const PAIEMENTS = {
  ok: true, devise: 'EUR', retenu: { v: 25, c: 'EUR' }, dispo: { v: 80, c: 'EUR' }, enCours: { v: 40, c: 'EUR' },
  retenues: [
    { id: 'H1', orderId: '27-00000001-0000', statut: 'FUNDS_ON_HOLD', sens: 'CREDIT', montant: { v: 15, c: 'EUR' }, date: iso(MAINTENANT - 3 * JOUR), raison: 'Funds on hold until delivery is confirmed. Estimated release 2026-12-15.', liberation: '2026-12-15' },
    { id: 'H2', orderId: '27-00000002-0000', statut: 'FUNDS_ON_HOLD', sens: 'CREDIT', montant: { v: 10, c: 'EUR' }, date: iso(MAINTENANT - 2 * JOUR), raison: 'Funds on hold: new seller.', liberation: null },
  ],
  couverture: { n: 2, somme: 25, total: 25, sansMontant: 0, complet: true, entiere: true },
  prochain: { date: iso(MAINTENANT - JOUR), montant: { v: 33, c: 'EUR' }, statut: 'INITIATED' },
  derniers: [
    { id: 'P2', statut: 'SUCCEEDED', date: iso(MAINTENANT - 6 * JOUR), montant: { v: 70, c: 'EUR' }, n: 2, vers: 'BANK •••• 4321' },
    { id: 'P1', statut: 'SUCCEEDED', date: iso(MAINTENANT - 20 * JOUR), montant: { v: 60, c: 'EUR' }, n: 2, vers: '' },
  ],
  apart: [{ devise: 'GBP', retenu: 40, nRetenues: 1, nVersements: 1, verse: 99 }],
  ko: { versements: null, retenues: null }, lu: MAINTENANT,
};
const ARGENT = { ok: true, solde: { dispo: { v: 80, c: 'EUR' }, enCours: { v: 40, c: 'EUR' }, retenu: { v: 25, c: 'EUR' }, total: { v: 145, c: 'EUR' } }, versements: [], commandes: {}, horsVente: {}, complet: true };
const ACHETEURS = [
  { acheteur: 'client_fidele', n: 4, dernier: iso(MAINTENANT - 2 * JOUR), comptes: ['principal'], achats: 3, dates: [iso(MAINTENANT - 40 * JOUR), iso(MAINTENANT - 10 * JOUR), iso(MAINTENANT - 2 * JOUR)], aVerifier: 1, revient: true },
  { acheteur: 'une_fois', n: 1, dernier: iso(MAINTENANT - 5 * JOUR), comptes: ['principal'], achats: 1, dates: [iso(MAINTENANT - 5 * JOUR)], aVerifier: 0, revient: false },
];
const FICHE = { ok: true, acheteur: 'client_fidele', cle: 'client_fidele',
  commandes: [{ orderId: '27-00000003-0000', date: iso(MAINTENANT - 2 * JOUR), titre: 'Article 3', itemId: '110000000003', n: 1, montant: '30.00', devise: 'EUR', etat: { label: 'Expédiée', kind: 'shipped' }, compte: 'principal' }],
  total: { eur: '90.00', nCompte: 3, illisibles: 0, autresDevises: [] },
  fidelite: { achats: 3, dates: ACHETEURS[0].dates, aVerifier: 1, revient: true },
  comptes: ['principal'], commandesLues: 12, messages: [], avis: [], avisSur: 200, litiges: [], litigesManque: [], exclu: false, lienBloquer: 'https://www.ebay.fr/bmgt/BuyerBlock' };

let rows = [], envois = [], SC = {};
const remettre = (sc = {}) => {
  SC = { ...sc };
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { items: [], capturedAt: MAINTENANT } },
    { id: 'ebay_orders', data: { orders: [], capturedAt: MAINTENANT } },
  ];
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
    localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair');
  } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    if (body.action === 'paiements') { if (SC.paiementsKo > 0) { SC.paiementsKo--; return j({ ok: false, reason: 'injoignable', error: 'eBay injoignable.' }); } return j(PAIEMENTS); }
    if (body.action === 'argent') return j(ARGENT);
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT, argent: { solde: ARGENT.solde, versements: [] }, trafic: { annonces: [], invisibles: { invisibles: [], sansChiffres: [] } }, sante: {}, evaluations: { score: 10, pourcent: 100, an: { positives: 10, neutres: 0, negatives: 0 }, dernieres: [] }, litiges: { paiement: [], reclamations: [], cas: [] }, offres: { n: 0, auMoins: false }, messages: { n: 0, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'crmacheteurs') return j({ ok: true, acheteurs: ACHETEURS, commandesLues: 12 });
    if (body.action === 'crmfiche') return j(FICHE);
    if (body.action === 'crmreglages') return j({ ok: true, reglages: { auto: {}, modeles: [] } });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom) => { try { await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-paiements-${nom}.png`), fullPage: false }); } catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
const mesures = (pg, portee) => pg.evaluate((portee) => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], hors: [] };
  for (const x of document.querySelectorAll(portee)) {
    const b = x.getBoundingClientRect();
    if (b.width && b.height < 43.5 && (x.tagName === 'BUTTON' || x.tagName === 'A' || x.getAttribute('role') === 'button')) r.petits.push((x.textContent || '').trim().slice(0, 30) + ' ' + Math.round(b.height));
    if (b.width && (b.right > window.innerWidth + 1 || b.left < -1)) r.hors.push((x.textContent || '').trim().slice(0, 30));
  }
  return r;
}, portee);

async function jouer(b, vp, sombre) {
  const nom = vp.width + '-' + (sombre ? 'sombre' : 'clair');
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' P paiements', async () => {
    await aller(pg, 'tab=plat_ebay&section=argent');
    await attendre(pg, '[data-ebp="lu"]');
    dit((await pg.getAttribute('[data-ebp-retenu]', 'data-ebp-retenu')) === '25', `P1 ${nom}. retenu 25,00 € lu`);
    const t1 = await pg.textContent('[data-ebp-retenue="H1"]');
    dit(/delivery is confirmed/.test(t1) && /15 déc/.test(t1), `P2 ${nom}. la raison d’eBay mot pour mot et la libération lue (15 déc.)`, t1);
    const t2 = await pg.textContent('[data-ebp-retenue="H2"]');
    dit(/non donnée/.test(t2), `P3 ${nom}. libération non écrite par eBay ⇒ « non donnée »`, t2);
    dit((await pg.getAttribute('[data-ebp-prochain]', 'data-ebp-prochain')) === iso(MAINTENANT - JOUR).slice(0, 10) && /33,00/.test(await pg.textContent('[data-ebp-prochain]')), `P4 ${nom}. le prochain versement est daté (33,00 €)`);
    const der = await pg.$$eval('[data-ebp-dernier]', (l) => l.map((x) => x.getAttribute('data-ebp-dernier')));
    dit(der.join(',') === 'P2,P1', `P5 ${nom}. derniers versements, le plus récent d’abord`, der.join(','));
    dit((await pg.getAttribute('[data-ebp-apart]', 'data-ebp-apart')) === 'GBP' && /£|GBP/.test(await pg.textContent('[data-ebp-apart-ligne="GBP"]')), `P6 ${nom}. la GBP est à part, en GBP`);
    const pied = await pg.$eval('[data-ebp="lu"] .ebt-pied', (x) => x.textContent).catch(() => '');
    dit(/tout le montant/.test(pied), `P7 ${nom}. la couverture est dite`, pied);
    const texte = await pg.textContent('[data-ebt="argent"]');
    dit(!/encaiss/i.test(texte), `P8 ${nom}. jamais « encaissé »`);
    const m = await mesures(pg, '[data-ebt="argent"] *');
    dit(m.horiz <= 0 && !m.hors.length && !m.petits.length, `V1 ${nom}. rien ne déborde, cibles ≥ 44 px`, JSON.stringify(m));
    await pg.$eval('[data-ebp="lu"]', (x) => x.scrollIntoView({ block: 'start' }));
    await capt(pg, nom + '-argent');
  });
  await essaie(nom + ' F fournitures', async () => {
    await aller(pg, 'tab=plat_ebay&section=tableau');
    await attendre(pg, '[data-ebf-lien]');
    const a = await pg.$eval('[data-ebf-lien]', (x) => ({ tag: x.tagName, href: x.getAttribute('href'), cible: x.getAttribute('target'), rel: x.getAttribute('rel'), txt: x.textContent }));
    dit(a.tag === 'A' && /^https:\/\/www\.ebay\.fr\/sch\//.test(a.href) && a.cible === '_blank' && /noopener/.test(a.rel) && /n’achète rien/.test(a.txt), `F1 ${nom}. fournitures : un lien externe vers eBay.fr, nouvel onglet, « VRM n’achète rien »`, JSON.stringify(a));
    const avant = envois.length;
    await pg.$eval('[data-ebf]', (x) => x.scrollIntoView({ block: 'center' }));
    dit(envois.slice(avant).length === 0, `F2 ${nom}. montrer le lien n’appelle rien`);
    const m = await mesures(pg, '[data-ebf] *');
    dit(!m.hors.length && !m.petits.length, `V2 ${nom}. le lien ≥ 44 px, dans l’écran`, JSON.stringify(m));
    await capt(pg, nom + '-fournitures');
  });
  await essaie(nom + ' C clients', async () => {
    await aller(pg, 'tab=plat_ebay&section=clients');
    await attendre(pg, '[data-crm-acheteur="client_fidele"]');
    const r = await pg.$eval('[data-crm-acheteur="client_fidele"]', (x) => ({ n: x.getAttribute('data-crm-revient'), t: x.textContent }));
    dit(r.n === '3' && /Revient/.test(r.t) && /3 achats/.test(r.t) && /7 déc/.test(r.t) && /30 oct/.test(r.t), `C1 ${nom}. « Revient » : 3 achats et leurs dates`, JSON.stringify(r));
    const u = await pg.$eval('[data-crm-acheteur="une_fois"]', (x) => ({ n: x.getAttribute('data-crm-revient'), t: x.textContent }));
    dit(u.n === '0' && !/Revient/.test(u.t), `C2 ${nom}. un seul achat ⇒ pas marqué`, JSON.stringify(u));
    await capt(pg, nom + '-clients');
    await pg.click('[data-crm-acheteur="client_fidele"]');
    await attendre(pg, '[data-crm-fiche-revient]');
    const f = await pg.$eval('[data-crm-fiche-revient]', (x) => x.textContent);
    dit(/Acheteur qui revient/.test(f) && /3 achats/.test(f) && /Information seule/.test(f) && /1 commande à vérifier/.test(f), `C3 ${nom}. la fiche : qui revient, ses dates, information seule`, f);
    await capt(pg, nom + '-fiche');
    const ecrits = envois.filter((e) => /^(crmecrire|crmregler|crmexclure|crmreintegrer|crmrepondreavis|crmcontester)$/.test(e.action || ''));
    dit(!ecrits.length, `C4 ${nom}. aucune écriture n’est partie`, JSON.stringify(ecrits));
    await pg.keyboard.press('Escape').catch(() => {});
  });
  await ctx.close();
  return errs;
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const erreurs = [];
  try {
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 982 }, false], [{ width: 1512, height: 982 }, true]]) erreurs.push(...(await jouer(b, vp, sombre)));
    // ── K : une lecture ratée, puis « Réessayer »
    remettre({ paiementsKo: 1 });
    const { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false);
    await essaie('K panne', async () => {
      await aller(pg, 'tab=plat_ebay&section=argent');
      await attendre(pg, '[data-ebp="ko"]');
      const r = await pg.$eval('[data-ebp="ko"]', (x) => ({ retenu: x.querySelector('[data-ebp-retenu]').textContent, prochain: x.querySelector('[data-ebp-prochain]').textContent, btn: !!x.querySelector('[data-ebp-reessayer]') }));
      dit(/—/.test(r.retenu) && !/0,00/.test(r.retenu) && /—/.test(r.prochain) && r.btn, 'K1. lecture ratée : « — » (jamais 0) et « Réessayer »', JSON.stringify(r));
      await pg.$eval('[data-ebp="ko"]', (x) => x.scrollIntoView({ block: 'start' }));
      await capt(pg, '390-clair-panne');
      await pg.click('[data-ebp-reessayer]');
      await attendre(pg, '[data-ebp="lu"]');
      dit(true, 'K2. « Réessayer » relit eBay et l’écran se remplit');
    });
    erreurs.push(...errs);
    await ctx.close();
    dit(!erreurs.length, 'V3. aucune erreur de page', erreurs.slice(0, 3).join(' | '));
  } finally { await b.close(); srv.close(); }
  console.log(`\n${okc} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
