require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════
//  « ENVOYER LA FACTURE À L'ACHETEUR » (29 nov. 2026, lot factures-acheteur) — l'écran RENDU, base INVENTÉE.
//  Julien (29 nov.) : « je veux qu'à côté de la vente on puisse appuyer sur « Envoyer la facture à l'acheteur » ».
//  Base : celle de design-passe (3 comptes) ; le 1er compte devient PRO (profil `business`), trois de ses ventes portent :
//    T1 un e-mail de vente Pro PROUVÉ (même n°, 60 s après, même prix) ⇒ « Envoyer la facture » à côté de la vente ;
//    T2 une facture émise et ENVOYÉE ⇒ « Envoyée le … » (coche), jamais un bouton ;
//    T3 une facture émise dont l'envoi a été REFUSÉ ⇒ « Échec : la raison » en ambre ;
//  et le compte 2 (particulier) : AUCUNE cellule.
//  Mesure, 390 tactile ET 1512, clair ET sombre :
//    R  ordinateur : la colonne « Facture » du tableau ; téléphone (« Terminées ») : la cellule SOUS la rangée ;
//    F  toucher « Envoyer la facture » ouvre LA feuille (destinataire prouvé), sans ouvrir la fiche de la vente ;
//    L  une facture émise : « Dans la conversation » — « Copier et ouvrir la conversation » crée UN lien (la route), le message
//       prêt porte le n° et le lien https ;
//    G  Argent → Factures : couverture « N sur M ventes Pro », filtres, l'échec dit avec « Renvoyer » ;
//    N  (lot 2) « En attente : tes ventes Vinted ne sont plus relues depuis le … » ; M le texte réglable (refus d'une
//       variable inconnue, aperçu, 5 langues) et « Poster aussi le lien… » éteint tant que l'extension ne sait pas ;
//    K  rien ne déborde ; cibles 44 au doigt ; aucune erreur d'app ; ≤ 1 bouton plein accent visible.
//  `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu). `SHOTS=dossier` garde les captures (DSF 2).
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const F = require('./_cellule-facture.cjs');   // (1er janv. 2027) au téléphone : la facture est sur la fiche de la vente
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-factures-acheteur');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (planté)', String((e && e.stack) || e).slice(0, 400)); } };
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
const CFG = { nom: 'Atelier Exemple', forme: 'EI', siret: SIRET, adresse: '1 rue des Essais', codePostal: '75011', ville: 'Paris', tva_regime: 'franchise', prefixe: 'FA', email: 'atelier@exemple.test', envoiPar: 'vrm' };

function baseFactures() {
  const b = base();
  const a0 = b.accounts[0], a1 = b.accounts[1];
  const sold = b.rows.find((r) => r.id === `harvest_${a0.vinted_user_id}_orders_sold`);
  const ventes = ((sold && sold.data.payload.my_orders) || []).filter((o) => o && o.transaction_id && o.date && o.price);
  const [v1, v2, v3] = ventes;
  b.rows.push({ id: `harvest_${a0.vinted_user_id}_profile`, data: { uid: String(a0.vinted_user_id), capturedAt: new Date().toISOString(), payload: { user: { id: Number(a0.vinted_user_id), login: a0.login, business: true, business_account_id: 4242 } } } });
  b.rows.push({ id: `harvest_${a1.vinted_user_id}_profile`, data: { uid: String(a1.vinted_user_id), capturedAt: new Date().toISOString(), payload: { user: { id: Number(a1.vinted_user_id), login: a1.login, business: false, business_account_id: null } } } });
  const prix = (o) => Number(typeof o.price === 'object' ? o.price.amount : o.price).toFixed(2);
  const mail = (o, nom, email) => ({ id: `email_sale_b${o.transaction_id}`, data: { type: 'vente', pro: true, transaction: String(o.transaction_id), pseudo: 'acheteuse_exemple', nomComplet: nom, adresse: 'rue Inventée, 12, Paris, 75011, FR, France', email, prix: prix(o), designation: o.title, receivedAt: new Date(Date.parse(o.date) + 60000).toISOString(), uid: String(a0.vinted_user_id), account: a0.login } });
  b.rows.push(mail(v1, 'Camille Exemple', 'camille@exemple.test'), mail(v2, 'Lou Exemple', 'lou@exemple.test'), mail(v3, 'Sam Exemple', 'sam@exemple.test'));
  const contenu = (o, numero, nom) => ({ type: 'facture', numero, emiseLe: new Date(Date.parse(o.date) + 3600e3).toISOString(), emiseJour: '', venteJour: '', regime: 'franchise',
    vendeur: { nom: 'Atelier Exemple EI', adresse: ['1 rue des Essais', '75011 Paris'], legal: ['SIRET ' + SIRET] }, acheteur: { nom, adresse: ['12 rue Inventée', '75011 Paris'], email: 'x@exemple.test' },
    lignes: [{ designation: o.title, quantite: 1, unite: Math.round(prix(o) * 100), total: Math.round(prix(o) * 100) }], totaux: { ht: Math.round(prix(o) * 100), tva: null, ttc: Math.round(prix(o) * 100) }, mentions: ['TVA non applicable, art. 293 B du CGI'] });
  const at2 = new Date(Date.parse(v2.date) + 7200e3).toISOString();
  b.rows.push({ id: `email_invoice_tx${v2.transaction_id}`, data: { type: 'facture_pro', number: 'FA-2026-0041', status: 'sent', transaction: String(v2.transaction_id), emiseLe: new Date(Date.parse(v2.date) + 3600e3).toISOString(), contenu: contenu(v2, 'FA-2026-0041', 'Lou Exemple'), preuve: { tx: String(v2.transaction_id) }, envoi: { etat: 'envoyee', at: at2, a: 'lou@exemple.test', via: 'vrm' }, envois: [{ etat: 'envoyee', at: at2, a: 'lou@exemple.test', via: 'vrm' }] } });
  b.rows.push({ id: `email_invoice_tx${v3.transaction_id}`, data: { type: 'facture_pro', number: 'FA-2026-0042', status: 'emise', transaction: String(v3.transaction_id), emiseLe: new Date(Date.parse(v3.date) + 3600e3).toISOString(), contenu: contenu(v3, 'FA-2026-0042', 'Sam Exemple'), preuve: { tx: String(v3.transaction_id) }, envoi: { etat: 'refusee', at: at2, a: 'sam@exemple.test', via: 'vrm', message: 'Le serveur d’envoi a refusé l’adresse (550)' }, envois: [{ etat: 'refusee', at: at2, a: 'sam@exemple.test', via: 'vrm' }] } });
  b.rows.push({ id: 'vrm_pro_facture', data: CFG });
  return { b, t1: String(v1.transaction_id), t2: String(v2.transaction_id), t3: String(v3.transaction_id), particulier: String(a1.vinted_user_id) };
}

const api = (journal) => (u, req) => {
  if (!/mode=facture-pro/.test(u)) return null;
  const corps = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : null;
  journal.push(corps || { get: true });
  if (!corps) return { ok: true, coffre: true, boite: { etat: 'aucune' }, fournisseurs: {}, prochain: 43, vrm: { pret: true, manque: [], plafond: 50, aujourdhui: 0 }, auto: { at: null, pause: null, essais: [{ tx: '7700000001', issue: 'pas-prouvee', raison: 'acheteur pas prouvé', at: '2026-11-29T21:51:09.726Z' }, { tx: '7700000002', issue: 'pas-prouvee', raison: 'acheteur pas prouvé', at: '2026-11-29T21:51:09.726Z' }] },
    // (29 nov., lot factures-acheteur-2) la liste des ventes Vinted plus relue depuis le 23 nov. (forme de la route `etat`)
    ventesVinted: { comptes: 3, derniere: '2026-11-23T07:13:53.143Z' } };
  if (corps.action === 'liens-vues') return { ok: true, vues: {} };
  if (corps.action === 'lien') return { ok: true, lien: { url: 'https://vrm.center/f/' + 'a'.repeat(32) + '.mq3x9k0.' + 'b'.repeat(22), exp: '2027-02-27T10:00:00.000Z', at: new Date().toISOString() }, numero: 'FA-2026-0041' };
  return { ok: false };
};

const fermerFeuille = async (pg, sel) => {
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  if (await pg.locator(sel).count()) { await pg.locator('[data-feuille-croix]').last().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500); }
  return (await pg.locator(sel).count()) === 0;
};
const mesure = (pg) => pg.evaluate(() => {
  const vw = window.innerWidth;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const hors = [...document.querySelectorAll('[data-fa-cellule] *, [data-fa-cellule], .vrm-fp-registre *')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).map((e) => String(e.className || e.tagName).slice(0, 40));
  const pleins = [...document.querySelectorAll('.n-bouton[data-n-variante="plein"], .sb-btn-plein, .vrm-b-primaire')].filter(vis).length;
  return { deb: Math.max(0, document.documentElement.scrollWidth - vw), hors: hors.slice(0, 5), pleins };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  await new Promise((r) => srv.listen(PORT, r));
  try {
    for (const W of LARG) for (const th of THEMES) {
      const sombre = th === 'sombre'; const tel = W < 600; const nom = `${W}-${th}`;
      console.log(`\n— ${nom}`);
      const { b, t1, t2, t3, particulier } = baseFactures();
      F.dejaVuPro(b.main[0].data, b.accounts.map((x) => x.vinted_user_id));
      const journal = [];
      const { ctx, pg, erreurs } = await ouvrir(nav, { W: tel ? 390 : 1512, sombre, b, url: '/?tab=ventes', dsf: DSF, api: api(journal) });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      await essaie('R', async () => {
        await F.terminees(pg);
        const cel = (tx) => pg.locator(`[data-fa-cellule][data-fa-tx="${tx}"]`).first();
        await F.celluleFacture(pg, t1, { tel });
        const e1 = await cel(t1).locator('[data-fa-etat]').first().getAttribute('data-fa-etat').catch(() => null);
        const txt1 = await cel(t1).innerText().catch(() => '');
        dit(e1 === 'a-faire' && /Envoyer la facture/.test(txt1), `R1 ${tel ? 'rangée' : 'tableau, colonne « Facture »'} : « Envoyer la facture » à côté de la vente prouvée`, `${e1} ${txt1}`);
        if (tel) await pg.screenshot({ path: path.join(SHOTS, `fa-fiche-${nom}.png`) });
        if (tel) { const h = await cel(t1).locator('button').first().evaluate((x) => x.getBoundingClientRect().height); dit(h >= 43.5, 'K2 cible au doigt ≥ 44 px', h); }
        await F.celluleFacture(pg, t2, { tel });
        const e2 = await cel(t2).locator('[data-fa-etat]').first().getAttribute('data-fa-etat').catch(() => null);
        dit(e2 === 'envoyee' && /Envoyée le/.test(await cel(t2).innerText().catch(() => '')) && await cel(t2).locator('.vrm-fa-envoyer').count() === 0, 'R2 facture envoyée : « Envoyée le … », aucun bouton', e2);
        await F.celluleFacture(pg, t3, { tel });
        const e3 = await cel(t3).locator('[data-fa-etat]').first().getAttribute('data-fa-etat').catch(() => null);
        dit(e3 === 'echec' && /Échec : Le serveur d’envoi a refusé/.test(await cel(t3).innerText().catch(() => '')), 'R3 envoi refusé : « Échec : la raison » (ambre)', e3);
        const nPart = await pg.evaluate((u) => [...document.querySelectorAll('[data-fa-cellule]')].filter((c) => { const row = c.closest('tr, .n-rangee'); return row && row.getAttribute('data-toutes-compte') && row.getAttribute('data-toutes-compte') === u; }).length, particulier);
        dit(nPart === 0, 'R4 compte particulier : aucune cellule de facture');
        const m = await mesure(pg);
        dit(m.deb <= 1 && !m.hors.length, 'K1 rien ne déborde', m);
        if (!tel) {   // (1er janv. 2027) l'état d'une facture et le « ⋯ » de sa rangée ne se touchent pas : 8 px au moins entre le texte et les points
          const ecarts = await pg.evaluate(() => [...document.querySelectorAll('tr [data-fa-cellule]')].map((c) => { const t = c.firstElementChild.getBoundingClientRect(); const g = [...c.closest('tr').querySelectorAll('button svg')].map((s) => s.getBoundingClientRect()).filter((r) => r.width && r.left > t.left + 40 && !c.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).pop(); return g ? { t: c.textContent.slice(0, 30), px: Math.round(g.left - t.right) } : null; }).filter(Boolean));
          dit(ecarts.length >= 3 && ecarts.every((x) => x.px >= 8), 'K2 la facture ne touche pas le « ⋯ » de sa rangée', ecarts);
        }
        await pg.screenshot({ path: path.join(SHOTS, `fa-ventes-${nom}.png`) });
      });
      await essaie('F', async () => {
        await F.celluleFacture(pg, t1, { tel });
        const avant = await pg.evaluate(() => document.querySelectorAll('[data-fiche-paire]').length);
        await pg.locator(`[data-fa-cellule][data-fa-tx="${t1}"] .vrm-fa-envoyer`).first().click({ timeout: 20000 });
        const f = pg.locator(`[data-fp-feuille-vente="${t1}"]`);
        await f.waitFor({ timeout: 10000 });
        await pg.waitForTimeout(800);
        const t = (await f.innerText()).replace(/\s+/g, ' ');
        const fiche = await pg.evaluate(() => document.querySelectorAll('[data-fiche-paire]').length);
        dit(/Camille Exemple/.test(t) && /camille@exemple\.test/.test(t) && !/Lou Exemple/.test(t), 'F1 la feuille : le destinataire PROUVÉ de CETTE vente', t.slice(0, 200));
        dit(avant === fiche && (tel || !avant), 'F2 le toucher n’ouvre aucune fiche de plus derrière la feuille', { avant, fiche });
        // (1er janv. 2027) … et la feuille est DEVANT : au téléphone elle s'ouvrait derrière la fiche (présente dans la page, invisible).
        const devant = await f.evaluate((e) => { const b = [...e.querySelectorAll('button')].map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0 && r.top >= 0 && r.bottom <= innerHeight)[0]; if (!b) return false; const p = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!p && (e.contains(p) || p.contains(e)); });
        dit(devant, 'F2b la feuille est au premier plan (un bouton se touche vraiment)');
        dit(journal.filter((x) => x.action === 'emettre' || x.action === 'envoyer').length === 0, 'F3 rien n’est émis ni envoyé sans SON toucher dans la feuille');
        await pg.screenshot({ path: path.join(SHOTS, `fa-feuille-${nom}.png`) });
        dit(await fermerFeuille(pg, `[data-fp-feuille-vente="${t1}"]`), 'F4 la feuille se ferme');
        if (tel) await pg.screenshot({ path: path.join(SHOTS, `fa-ferme-${nom}.png`) });
      });
      await essaie('L', async () => {
        await F.celluleFacture(pg, t3, { tel });
        const b3 = pg.locator(`[data-fa-cellule][data-fa-tx="${t3}"] button`).first();
        if (SHOTS && !(await b3.count())) await pg.screenshot({ path: path.join(SHOTS, `fa-L-${nom}.png`) });
        await b3.scrollIntoViewIfNeeded();
        // (un toast « Mis à jour » peut passer dessus au même moment) : le toucher, puis le clic du DOM s'il a été retenu.
        await b3.click({ timeout: 4000 }).catch(() => b3.evaluate((x) => x.click()));
        const f = pg.locator(`[data-fp-feuille-vente="${t3}"]`);
        await f.waitFor({ timeout: 10000 });
        const conv = f.locator('[data-fa-conv="vinted"]');
        await conv.waitFor({ timeout: 6000 });
        await pg.evaluate(() => { window.open = () => ({}); try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x) => { window.__copie = x; } }, configurable: true }); } catch (_) {} });
        await conv.locator('[data-fa-copier-ouvrir]').click();
        await conv.locator('[data-fa-texte]').waitFor({ timeout: 6000 });
        const texte = await conv.locator('[data-fa-texte]').inputValue();
        dit(/FA-2026-0042/.test(texte) && /https:\/\/vrm\.center\/f\//.test(texte) && journal.filter((x) => x.action === 'lien').length === 1, 'L1 « Copier et ouvrir la conversation » : UN lien créé, le message prêt (n° + lien https)', texte);
        dit(/Échec : Le serveur d’envoi a refusé/.test(await f.innerText()) || /Pas envoyée|refusé/.test(await f.innerText()), 'L2 la feuille dit l’échec et sa raison');
        await conv.scrollIntoViewIfNeeded();
        await pg.screenshot({ path: path.join(SHOTS, `fa-conversation-${nom}.png`) });
        await fermerFeuille(pg, `[data-fp-feuille-vente="${t3}"]`);
      });
      dit(!erreurs.length, 'K3 aucune erreur d’app (Ventes)', erreurs.join(' | '));
      await ctx.close();

      // Argent → Factures
      const o2 = await ouvrir(nav, { W: tel ? 390 : 1512, sombre, b, url: '/?tab=invoices', dsf: DSF, api: api([]) });
      await essaie('G', async () => {
        const reg = o2.pg.locator('.vrm-fp-registre').first();
        await reg.waitFor({ timeout: 30000 });
        await o2.pg.waitForTimeout(1500);
        await reg.scrollIntoViewIfNeeded();
        const couv = reg.locator('[data-fa-couv-m]');
        const per = await reg.getAttribute('data-fp-registre-periode');
        const c = (await couv.count()) ? { n: await couv.getAttribute('data-fa-couv-n'), m: await couv.getAttribute('data-fa-couv-m'), t: await couv.innerText() } : null;
        dit(c && Number(c.m) >= 1 && Number(c.n) <= Number(c.m) && /sur/.test(c.t), 'G1 la couverture du mois : « N sur M ventes Pro facturées »', { per, c });
        dit(await reg.locator('[data-fa-filtre-choix]').count() === 5, 'G2 les filtres : toutes · envoyées · à envoyer · échec · avoirs');
        const choisir = async (k) => { const c = reg.locator(`[data-fa-filtre-choix="${k}"]`); await c.click({ timeout: 4000 }).catch(() => c.evaluate((x) => x.click())); };
        await choisir('echec');
        await o2.pg.waitForTimeout(400);
        const etats = await reg.locator('li[data-fa-etat]').evaluateAll((l) => l.map((x) => x.getAttribute('data-fa-etat')));
        dit(etats.length >= 1 && etats.every((x) => x === 'echec' || x === 'incertaine') && await reg.locator('[data-fa-renvoyer]').count() >= 1, 'G3 « Échec » : seulement les échecs, chacun avec « Renvoyer »', etats);
        const m = await mesure(o2.pg);
        dit(m.deb <= 1 && !m.hors.length, 'K4 Factures : rien ne déborde', m);
        await o2.pg.screenshot({ path: path.join(SHOTS, `fa-factures-${nom}.png`) });
        await choisir('toutes'); await o2.pg.waitForTimeout(300);
        await reg.scrollIntoViewIfNeeded();
        await o2.pg.screenshot({ path: path.join(SHOTS, `fa-factures-toutes-${nom}.png`) });
      });
      // (29 nov., lot factures-acheteur-2) N « En attente : tes ventes Vinted ne sont plus relues depuis le … » ; M le texte réglable.
      await essaie('N', async () => {
        const a = o2.pg.locator('[data-fp-attente-ventes]').first();
        await a.waitFor({ timeout: 10000 });
        const t = (await a.innerText()).replace(/\s+/g, ' ');
        dit(await a.getAttribute('data-fp-attente-ventes') === '2' && /ne sont plus relues depuis le 23\/11\/2026/.test(t) && /2 factures attendent/.test(t) && /Mes ventes/.test(t),
          'N1 « En attente : tes ventes Vinted ne sont plus relues depuis le 23/11/2026 », le nombre et le geste', t);
        await a.scrollIntoViewIfNeeded();
        await o2.pg.screenshot({ path: path.join(SHOTS, `fa-attente-${nom}.png`) });
      });
      await essaie('M', async () => {
        const pg = o2.pg;
        // « Ma facture » : le menu « … » de l'écran Factures, puis « Ma facture ».
        const plus = pg.locator('[data-fac-plus]:visible');
        const toucher = async (l) => { await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 4000 }).catch(() => l.evaluate((x) => x.click())); };
        if (await plus.count()) { await toucher(plus.first()); await pg.locator('[data-fac-menu-geste="fiche"]').first().waitFor({ timeout: 6000 }); await toucher(pg.locator('[data-fac-menu-geste="fiche"]').first()); await pg.waitForTimeout(600); }
        else { const b = pg.locator('button:visible', { hasText: /^\s*Ma facture\s*$/ }).first(); await b.scrollIntoViewIfNeeded(); await b.click({ timeout: 4000 }).catch(() => b.evaluate((x) => x.click())); }
        const s = pg.locator('[data-fp-champ="messageConv"]').first();
        await s.waitFor({ timeout: 15000 }); await s.scrollIntoViewIfNeeded();
        const ecrits = [];
        pg.on('request', (r) => { if (/rest\/v1\/app_data/.test(r.url()) && r.method() !== 'GET') ecrits.push(r.postData() || ''); });
        const ta = s.locator('[data-fp-conv-texte]');
        await ta.fill('Bonjour {client} : {lien}'); await pg.waitForTimeout(1800);
        const refus = await s.locator('[data-fp-conv-refus]').getAttribute('data-fp-conv-refus').catch(() => null);
        dit(refus === 'inconnue' && /\{client\} n’existe pas/.test(await s.innerText()) && !ecrits.some((x) => /\{client\}/.test(x)), 'M1 une variable inconnue : dite, JAMAIS enregistrée', { refus, ecrits: ecrits.length });
        await ta.fill('Coucou {prenom}, ta facture {numero} ({montant}) : {lien}'); await pg.waitForTimeout(1800);
        const ap = await s.locator('[data-fp-conv-apercu] pre').innerText().catch(() => '');
        dit(/^Coucou Camille, ta facture FA-2026-0042 \(45,00 €\) : https:\/\/vrm\.center\/f\/exemple$/.test(ap) && ecrits.some((x) => /Coucou \{prenom\}/.test(x)), 'M2 un texte valide : aperçu rempli (exemple inventé) et enregistré', { ap, n: ecrits.length });
        await pg.screenshot({ path: path.join(SHOTS, `fa-texte-${nom}.png`) });
        // (14 déc., lot factures-simples) E : « L'e-mail des factures » — une variable inconnue dite et JAMAIS enregistrée ;
        // SON objet et SON texte remplis dans l'aperçu, et enregistrés.
        { const e = pg.locator('[data-fp-email-reglage]');
          if (await e.count()) {
            await e.scrollIntoViewIfNeeded();
            const n0 = ecrits.length;
            await e.locator('[data-fp-champ="sujet"] input').fill('Facture {nom}'); await pg.waitForTimeout(1500);
            dit(await e.locator('[data-fm-refus="sujet"]').count() === 1 && !ecrits.slice(n0).some((x) => /\{nom\}/.test(x)), 'E1 objet avec une variable inconnue : dit, JAMAIS enregistré');
            await e.locator('[data-fp-champ="sujet"] input').fill('Ta facture {numéro}');
            await e.locator('[data-fp-champ="message"] textarea').fill('Merci {prénom} ! Ta facture de {montant} est jointe.'); await pg.waitForTimeout(1800);
            const sj = await e.locator('[data-fm-apercu-sujet]').innerText().catch(() => '');
            const tx = await e.locator('[data-fm-apercu-texte]').innerText().catch(() => '');
            dit(/^Ta facture FA-\d{4}-\d+/.test(sj) && /^Merci Camille ! Ta facture de [\d,]+\s€ est jointe\.$/.test(tx) && ecrits.slice(n0).some((x) => /Ta facture \{numéro\}/.test(x)), 'E2 SON objet et SON texte : aperçu rempli, enregistrés', { sj, tx });
            await e.screenshot({ path: path.join(SHOTS, `fa-email-${nom}.png`) });
          } else dit(false, 'E0 « L’e-mail des factures » est rendu');
        }
        await ta.fill(''); const de = s.locator('[data-fp-langue="de"]'); await de.click({ timeout: 4000 }).catch(() => de.evaluate((x) => x.click())); await pg.waitForTimeout(800);
        const ap2 = await s.locator('[data-fp-conv-apercu] pre').innerText().catch(() => '');
        dit(/^Hallo Camille, hier ist die Rechnung FA-2026-0042/.test(ap2), 'M3 vide = le texte proposé, dans la langue choisie (5 langues)', ap2);
        const auto = s.locator('[data-fp-conv-auto]');
        dit(await auto.getAttribute('data-fp-conv-cap') === 'pas-encore' && await auto.getAttribute('data-fp-conv-auto') === 'off' && await auto.locator('input[type="checkbox"]').isDisabled() && /ne sait pas encore le faire/.test(await auto.innerText()),
          'M4 « Poster aussi le lien dans la conversation » : éteint, « Ton extension ne sait pas encore le faire », rien de promis');
        const h = await s.locator('[data-fp-langue]').first().evaluate((x) => x.getBoundingClientRect().height);
        dit(h >= 43.5, 'M5 les choix de langue : 44 px au doigt', h);
        const m = await mesure(pg);
        dit(m.deb <= 1, 'M6 rien ne déborde', m);
        await s.scrollIntoViewIfNeeded();
        await pg.screenshot({ path: path.join(SHOTS, `fa-texte-de-${nom}.png`) });
      });
      dit(!o2.erreurs.length, 'K5 aucune erreur d’app (Factures)', o2.erreurs.join(' | '));
      await o2.ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
