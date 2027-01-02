require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════
//  « ENVOYER LA FACTURE » SUR CHAQUE VENTE PRO (30 nov. 2026, lot facture-acheteur-pro-bouton) — l'app RENDUE, base INVENTÉE.
//  Julien (30 nov.) : « J'ai toujours pas le bouton pour les comptes pro pour envoyer la facture. Donc, fais ça bien. »
//  puis, sur Argent → Factures : « c'est atroce, on dirait une liste de courses ».
//  Base : celle de design-passe ; le 1er compte est PRO. Ses ventes :
//    TA  une vente « À envoyer » (liste lue), e-mail Pro 60 s après ⇒ prouvée ;
//    TB  une vente vue par e-mail SEULEMENT (la liste n'est plus relue), sa TRANSACTION Vinted lue (vendeur, même pseudo)
//        ⇒ prouvée par la transaction ;
//    TC  une vente vue par e-mail seulement, rien de Vinted ⇒ « pas prouvée », la raison précise, rien ne part ;
//    TD  une vente terminée dont la facture est ENVOYÉE ⇒ « Envoyée le … · Revoir », jamais renvoyée seule.
//  Mesure, 390 tactile ET 1512, clair ET sombre :
//    A  la fiche d'une vente « À envoyer » porte « Envoyer la facture » ; le toucher ouvre la feuille (aperçu, destinataire),
//       RIEN n'est émis ni envoyé ; « Envoyer la facture » + confirmation ⇒ UNE émission, UN envoi ;
//    B  Terminées / tableau : TB « Envoyer la facture » (prouvée), TC le bouton + « Vinted n'a rien transmis… », son toucher
//       dit pourquoi (aucun envoi) ; TD « Envoyée le … » + « Revoir » (aucun envoi) ;
//    C  Argent → Factures : « À envoyer » en rangées (photo, prix, pastille, Pro), la raison commune UNE fois, le geste de
//       série = 2 (jamais les pas prouvées) ;
//    D  « Ma facture » incomplète (SIRET, régime de TVA) : le bouton dit « Il manque : ton SIRET, ton régime de TVA » et
//       ouvre la fiche ; aucun envoi ; Factures : aucun geste de série ;
//    E  Messages : la conversation de la vente TA porte « Envoyer la facture » ;
//    K  rien ne déborde ; 44 px au doigt ; aucune erreur d'app.
//  `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu). `SHOTS=dossier` garde les captures.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const F = require('./_cellule-facture.cjs');   // (2 janv. 2027) Ventes → « Terminées » ; au téléphone la facture est sur la fiche de la vente
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-facture-pro-bouton');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const ETAPES = liste('ETAPES', 'A,B,C,D,E');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (planté)', String((e && e.stack) || e).slice(0, 400)); } };
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
const CFG = { nom: 'Atelier Exemple', forme: 'EI', siret: SIRET, adresse: '1 rue des Essais', codePostal: '75011', ville: 'Paris', tva_regime: 'franchise', prefixe: 'FA', email: 'atelier@exemple.test', envoiPar: 'vrm' };
const TB = '7712345001', TC = '7712345002', CONV = 990001;

function baseFactures({ incomplete = false } = {}) {
  const b = base();
  F.dejaVuPro(b.main[0].data, b.accounts.map((x) => x.vinted_user_id));   // « Compte pro détecté » (une fois) déjà répondu : sa feuille couvrait l'écran et le banc touchait DESSOUS
  const a0 = b.accounts[0], a1 = b.accounts[1], uid = String(a0.vinted_user_id);
  const sold = b.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  const ventes = sold.data.payload.my_orders;
  const vA = ventes.find((o) => o.status === 'Le paiement a été validé');
  const vD = ventes.find((o) => o.status === 'Commande finalisée');
  b.rows.push({ id: `harvest_${uid}_profile`, data: { uid, capturedAt: new Date().toISOString(), payload: { user: { id: Number(uid), login: a0.login, business: true, business_account_id: 4242 } } } });
  b.rows.push({ id: `harvest_${a1.vinted_user_id}_profile`, data: { uid: String(a1.vinted_user_id), capturedAt: new Date().toISOString(), payload: { user: { id: Number(a1.vinted_user_id), login: a1.login, business: false, business_account_id: null } } } });
  const prix = (o) => Number(typeof o.price === 'object' ? o.price.amount : o.price).toFixed(2);
  const mail = (tx, o) => ({ id: `email_sale_b${tx}`, data: { type: 'vente', pro: true, transaction: String(tx), uid, account: a0.login, adresse: 'rue Inventée, 12, Paris, 75011, FR, France', ...o } });
  b.rows.push(mail(vA.transaction_id, { pseudo: 'camille_ex', nomComplet: 'Camille Exemple', email: 'camille@exemple.test', prix: prix(vA), designation: vA.title, receivedAt: new Date(Date.parse(vA.date) + 60000).toISOString() }));
  b.rows.push(mail(vD.transaction_id, { pseudo: 'lou_ex', nomComplet: 'Lou Exemple', email: 'lou@exemple.test', prix: prix(vD), designation: vD.title, receivedAt: new Date(Date.parse(vD.date) + 60000).toISOString() }));
  const recent = new Date(Date.now() - 30000).toISOString();
  b.rows.push(mail(TB, { pseudo: 'sam_ex', nomComplet: 'Sam Exemple', email: 'sam@exemple.test', prix: '64.00', designation: 'Nike Dunk Low Panda taille 43', receivedAt: recent, photo: 'https://images1.vinted.net/t/tb/f800/v.jpeg?s=abc' }));
  b.rows.push(mail(TC, { pseudo: 'noa_ex', nomComplet: 'Noa Exemple', email: 'noa@exemple.test', prix: '52.00', designation: 'Adidas Samba OG taille 41', receivedAt: recent }));
  b.rows.push({ id: `harvest_${uid}_txn_${TB}`, data: { capturedAt: recent, payload: { transaction: { id: Number(TB), item_id: 88001, status: 230, status_title: 'Le paiement a été validé', user_side: 'seller', buyer: { login: 'Sam_Ex' }, offer: { price: { amount: '64.75', currency_code: 'EUR' } } } } } });
  const at2 = new Date(Date.parse(vD.date) + 7200e3).toISOString();
  b.rows.push({ id: `email_invoice_tx${vD.transaction_id}`, data: { type: 'facture_pro', number: 'FA-2026-0041', status: 'sent', transaction: String(vD.transaction_id), emiseLe: new Date(Date.parse(vD.date) + 3600e3).toISOString(), contenu: null, preuve: { tx: String(vD.transaction_id) }, envoi: { etat: 'envoyee', at: at2, a: 'lou@exemple.test', via: 'vrm' }, envois: [{ etat: 'envoyee', at: at2, a: 'lou@exemple.test', via: 'vrm' }] } });
  b.rows.push({ id: 'vrm_pro_facture', data: incomplete ? { ...CFG, siret: '', tva_regime: '' } : CFG });
  // La conversation de la vente TA (Messages) : côté vendeur, en tête de la boîte.
  const inbox = b.rows.find((r) => r.id === `harvest_${uid}_inbox`);
  if (inbox) inbox.data.payload.conversations.unshift({ id: CONV, unread: true, updated_at: new Date().toISOString(), opposite_user: { id: 99001, login: 'camille_ex' }, item_count: 1, description: 'Merci, j’ai besoin de la facture' });
  b.rows.push({ id: `harvest_${uid}_conv_${CONV}`, data: { capturedAt: new Date().toISOString(), payload: { conversation: { id: CONV, opposite_user: { id: 99001, login: 'camille_ex' }, transaction: { id: vA.transaction_id, item_id: vA.item_id, status: 230, current_user_side: 'seller', item_title: vA.title }, allow_reply: true,
    messages: [{ id: CONV * 10, created_at_ts: new Date().toISOString(), entity_type: 'message', entity: { id: CONV * 10, user_id: 99001, body: 'Bonjour, il me faut une facture au nom de ma société.' } }] } } } });
  return { b, TA: String(vA.transaction_id), TD: String(vD.transaction_id) };
}

const api = (journal) => (u, req) => {
  if (!/mode=facture-pro/.test(u)) return null;
  const corps = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : null;
  journal.push(corps || { get: true });
  if (!corps) return { ok: true, coffre: true, boite: { etat: 'aucune' }, fournisseurs: {}, prochain: 43, vrm: { pret: true, manque: [], plafond: 50, aujourdhui: 0 }, auto: { at: null, pause: null, essais: [] }, ventesVinted: { comptes: 3, derniere: '2026-11-23T07:13:53.143Z' } };
  if (corps.action === 'liens-vues') return { ok: true, vues: {} };
  if (corps.action === 'emettre') return { ok: true, facture: { numero: 'FA-2026-0043', emiseLe: new Date().toISOString() } };
  if (corps.action === 'envoyer') return { ok: true, issue: 'envoye', envoi: { etat: 'envoyee', at: new Date().toISOString(), a: 'camille@exemple.test', via: 'vrm' }, envois: [] };
  return { ok: false };
};
const envois = (j) => j.filter((x) => x.action === 'emettre' || x.action === 'envoyer');
const fermerFeuille = async (pg, sel) => {
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  if (await pg.locator(sel).count()) { await pg.locator('[data-feuille-croix]').last().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500); }
  return (await pg.locator(sel).count()) === 0;
};
const toucher = async (l) => { await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 8000 }); };   // (2 janv. 2027) jamais un clic forcé sous une feuille : ce qu'un doigt ne peut pas toucher est rouge
const mesure = (pg) => pg.evaluate(() => {
  const vw = window.innerWidth;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const hors = [...document.querySelectorAll('[data-fa-cellule] *, [data-fa-cellule], .vrm-fp-a-envoyer *')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).map((e) => String(e.className || e.tagName).slice(0, 40));
  return { deb: Math.max(0, document.documentElement.scrollWidth - vw), hors: hors.slice(0, 5) };
});
const ongletVentes = async (pg, n) => {
  await pg.locator('[data-vn="ventes"] .n-segmente [role="radio"], .n-vt-segment .n-segmente [role="radio"], [data-vn="ventes"] .n-segmente button').nth(n).click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1500);
};

const toutes = async (pg) => {
  const t = pg.locator('[data-vq-toutes], [data-colis-onglet-choix="toutes"]').filter({ visible: true }).first();
  await t.waitFor({ timeout: 20000 }); await t.click({ timeout: 8000 }); await pg.waitForTimeout(1500);
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  await new Promise((r) => srv.listen(PORT, r));
  try {
    for (const W of LARG) for (const th of THEMES) {
      const sombre = th === 'sombre'; const tel = W < 600; const nom = `${W}-${th}`; const vue = tel ? 390 : 1512;
      console.log(`\n— ${nom}`);
      if (ETAPES.includes('A') || ETAPES.includes('B')) {
        const { b, TA, TD } = baseFactures();
        const journal = [];
        const { ctx, pg, erreurs } = await ouvrir(nav, { W: vue, sombre, b, url: '/?tab=ventes', dsf: DSF, api: api(journal) });
        await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        if (ETAPES.includes('A')) await essaie('A', async () => {
          await ongletVentes(pg, 0);
          const rang = pg.locator(`[data-vn-rang*="${TA}"]`).first();
          await rang.waitFor({ timeout: 20000 });
          // Le toucher sur le TITRE de la vente (au milieu de la rangée du tableau, il y a le champ « prix d’achat »).
          if (tel) await toucher(rang); else { await rang.scrollIntoViewIfNeeded().catch(() => {}); await rang.click({ position: { x: 220, y: 30 }, timeout: 5000 }); }
          if (tel) {   // (9 déc., maquette v4 07 validée) au téléphone la facture est derrière « ⋯ » de la vente ouverte
            const plus = pg.locator('[data-vn-v4-plus-fiche]').first(); await plus.waitFor({ timeout: 10000 });
            const titre = (await pg.locator('[data-vn-detail-tete] .n-v3-ligne-titre').first().innerText()).replace(/\s+/g, ' ').trim(), attendu = b.rows.flatMap((r) => (r.data && r.data.payload && r.data.payload.my_orders) || []).find((o) => String(o.transaction_id) === TA).title.replace(/\s+taille\s+\S+$/i, '');
            dit(titre.startsWith(attendu + ' · '), 'A0 le titre de la fiche se lit avec ses espaces', `${titre} / ${attendu}`);
            await toucher(plus);
          }
          const cel = pg.locator(`[data-fa-cellule="fiche"][data-fa-tx="${TA}"]`).first();
          await cel.waitFor({ timeout: 30000 }).catch(async (e) => { await pg.screenshot({ path: path.join(SHOTS, `fpb-A-echec-${nom}.png`) }); throw e; });
          const e = await cel.locator('[data-fa-etat]').first().getAttribute('data-fa-etat');
          const t = await cel.innerText();
          dit(e === 'a-faire' && /Envoyer la facture/.test(t), 'A1 la fiche d’une vente « À envoyer » d’un compte Pro : « Envoyer la facture »', `${e} ${t}`);
          if (tel) { const h = await cel.locator('button').first().evaluate((x) => x.getBoundingClientRect().height); dit(h >= 43.5, 'K1 44 px au doigt', h); }
          await pg.screenshot({ path: path.join(SHOTS, `fpb-fiche-a-envoyer-${nom}.png`) });
          await toucher(cel.locator('button').first());
          const f = pg.locator(`[data-fp-feuille-vente="${TA}"]`);
          await f.waitFor({ timeout: 10000 }); await pg.waitForTimeout(800);
          const tf = (await f.innerText()).replace(/\s+/g, ' ');
          dit(/Camille Exemple/.test(tf) && /camille@exemple\.test/.test(tf) && /Aperçu de la facture/.test(tf) && envois(journal).length === 0, 'A2 la feuille : destinataire prouvé, aperçu ; RIEN émis ni envoyé avant SON toucher', tf.slice(0, 200));
          await pg.screenshot({ path: path.join(SHOTS, `fpb-feuille-${nom}.png`) });
          await toucher(f.locator('[data-fp-emettre-envoyer]'));
          const conf = pg.locator('.vrm-confirmation').last();
          await conf.waitFor({ timeout: 6000 });
          dit(envois(journal).length === 0, 'A3 une confirmation d’abord (« Envoyer la facture ? »), rien n’est parti');
          await toucher(conf.getByRole('button', { name: /^Envoyer/ }).first());   // le geste par SON nom (l'ordre des boutons a changé)
          await pg.waitForTimeout(1500);
          const E = envois(journal);
          dit(E.length === 2 && E[0].action === 'emettre' && E[1].action === 'envoyer' && E.every((x) => x.tx === TA && x.confirme === true), 'A4 SON « Envoyer » : UNE émission puis UN envoi, pour CETTE vente', E);
          await fermerFeuille(pg, `[data-fp-feuille-vente="${TA}"]`);
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
        });
        if (ETAPES.includes('B')) await essaie('B', async () => {
          journal.length = 0;
          await pg.goto(`http://127.0.0.1:${PORT}/?tab=ventes`).catch(() => {}); await pg.waitForTimeout(3000);
          await toutes(pg);   // TB et TC sont payées, pas parties : « À expédier » et « Toutes », plus sous « Terminées »
          const cel = (tx) => pg.locator(`[data-fa-cellule][data-fa-tx="${tx}"]`).first();
          await F.celluleFacture(pg, TB, { tel });
          const eb = await cel(TB).locator('[data-fa-etat]').first().getAttribute('data-fa-etat');
          dit(eb === 'a-faire', 'B1 vente vue par e-mail, TRANSACTION Vinted lue (même acheteur) : « Envoyer la facture », prouvée', eb);
          await F.celluleFacture(pg, TC, { tel });
          const ec = await cel(TC).locator('[data-fa-etat]').first().getAttribute('data-fa-etat');
          const tc = await cel(TC).innerText();
          dit(ec === 'pas-prouvee' && /Envoyer la facture/.test(tc) && /Vinted n’a rien transmis/.test(tc), 'B2 rien de Vinted : le bouton reste, la raison dessous', `${ec} ${tc}`);
          const m0 = await mesure(pg); dit(m0.deb <= 1 && !m0.hors.length, 'K2 rien ne déborde (pas prouvée)', m0);
          await F.celluleFacture(pg, TD, { tel });
          const td = await cel(TD).innerText();
          dit(/Envoyée le/.test(td) && (tel ? /Revoir/.test(td) : true), `B3 facture envoyée : « Envoyée le … »${tel ? ' · Revoir' : ''}`, td);
          const m = await mesure(pg); dit(m.deb <= 1 && !m.hors.length, 'K2 rien ne déborde', m);
          await F.celluleFacture(pg, TC, { tel });
          await pg.screenshot({ path: path.join(SHOTS, `fpb-terminees-${nom}.png`) });
          await toucher(cel(TC).locator('button').first());
          const f = pg.locator(`[data-fp-feuille-vente="${TC}"]`);
          await f.waitFor({ timeout: 10000 });
          dit(await f.locator('[data-fp-preuve="vinted"]').count() === 1 && await f.locator('[data-fp-ouvrir-vinted]').count() === 1 && await f.locator('[data-fp-emettre-envoyer]').count() === 0,
            'B4 son toucher dit POURQUOI (rien transmis par Vinted) et le geste ; aucun bouton d’envoi');
          await pg.screenshot({ path: path.join(SHOTS, `fpb-pourquoi-${nom}.png`) });
          await fermerFeuille(pg, `[data-fp-feuille-vente="${TC}"]`);
          await F.celluleFacture(pg, TD, { tel });
          await toucher(cel(TD).locator('button').first());
          await pg.locator(`[data-fp-feuille-vente="${TD}"]`).waitFor({ timeout: 10000 });
          await pg.waitForTimeout(500);
          dit(envois(journal).length === 0, 'B5 « Revoir » une facture envoyée : rien n’est renvoyé seul');
          await fermerFeuille(pg, `[data-fp-feuille-vente="${TD}"]`);
        });
        dit(!erreurs.length, 'K3 aucune erreur d’app (Ventes)', erreurs.join(' | '));
        await ctx.close();
      }
      if (ETAPES.includes('C')) {
        const { b } = baseFactures();
        const o = await ouvrir(nav, { W: vue, sombre, b, url: '/?tab=invoices', dsf: DSF, api: api([]) });
        await essaie('C', async () => {
          const s = o.pg.locator('[data-fp-a-envoyer]').first();
          await s.waitFor({ timeout: 30000 }); await o.pg.waitForTimeout(1500);
          const prets = await s.getAttribute('data-fp-prets');
          const tout = await s.locator('[data-fp-tout-envoyer]').getAttribute('data-fp-tout-envoyer').catch(() => null);
          dit(prets === '2' && tout === '2', 'C1 le geste de série compte les 2 prêtes (jamais la pas prouvée)', { prets, tout });
          const r = s.locator('[data-fa-raison="vinted"]');
          dit(await r.count() === 1 && await r.getAttribute('data-n') === '1' && /Vinted n’a encore rien transmis/.test(await r.innerText()), 'C2 la raison commune dite UNE fois en tête');
          const lignes = await s.locator('[data-fa-ligne]').count();
          const rc = s.locator(`[data-fp-a-envoyer-tx="${TC}"]`);
          const txt = await rc.innerText();
          // (5 déc., Argent lisible) Les rangées sont RANGÉES PAR ÉTAT : l'état est le titre du groupe (plus une pastille par rangée),
          // la rangée entière se touche (UN geste), le nom de l'acheteur n'est plus écrit (la feuille le montre).
          const grpC = await rc.evaluate((e) => { const g = e.closest('[data-fa-groupe]'); return g ? g.getAttribute('data-fa-groupe') : ''; });
          dit(lignes >= 3 && /52,00/.test(txt) && !/Pas prouvée/.test(txt) && !/Vinted n’a encore rien transmis/.test(txt) && !/Noa Exemple/.test(txt) && /^attente-/.test(grpC)
            && await rc.locator('[data-fa-ligne-geste]').count() === 1,
            'C3 chaque rangée : titre, prix, compte · date, dans le groupe de SON état, UN geste (la rangée) — ni la raison, ni le nom de l’acheteur', { txt, grpC });
          const grpB = await s.locator(`[data-fp-a-envoyer-tx="${TB}"]`).evaluate((e) => { const g = e.closest('[data-fa-groupe]'); return g ? g.getAttribute('data-fa-groupe') : ''; });
          dit(grpB === 'pretes' && await s.locator('[data-fa-groupe="pretes"] [data-fp-tout-envoyer]').count() === 1, 'C4 la prête par la transaction : dans « Prêtes à envoyer », sous LE geste du groupe', grpB);
          // (5 déc., Julien : « un logo facture à la place de Pourquoi et Envoyer ») C6 : aucune ligne ne porte de bouton TEXTE « Pourquoi » /
          // « Envoyer » ; chaque ligne porte UN bouton icône facture, son état (`data-fa-icone-etat`) = celui de la vente, 44 px ; le titre dit
          // « Factures acheteurs » (`data-fa-titre-acheteurs`).
          const c6 = await s.evaluate((d, min) => {   // 44 px au doigt ; 36 px à la souris (densité de l'ordinateur, src/natif/refonte-ordi.css)
            const ETAT = { 'a-envoyer': 'prete', 'pas-prouvee': 'attente', 'a-annuler': 'avoir' };
            const L = [...d.querySelectorAll('[data-fa-ligne]')];
            return { n: L.length, titre: !!d.querySelector('[data-fa-titre-acheteurs]'),
              texte: L.flatMap((l) => [...l.querySelectorAll('button')].filter((b) => /^(Pourquoi|Envoyer)$/i.test((b.innerText || '').trim())).map(() => l.getAttribute('data-fa-ligne'))),
              faux: L.filter((l) => { const ic = l.querySelectorAll('button[data-fa-icone-etat]'); const e = l.getAttribute('data-fp-a-envoyer-etat');
                const r = ic[0] && ic[0].getBoundingClientRect();
                return ic.length !== 1 || ic[0].getAttribute('data-fa-icone-etat') !== (ETAT[e] || 'verifier') || !r || r.width < min || r.height < min || !ic[0].querySelector('svg'); }).map((l) => l.getAttribute('data-fa-ligne')) };
          }, tel ? 43.5 : 35.5);
          const c7 = await s.evaluate((d) => { const f = (e) => { if (!e) return null; const cs = getComputedStyle(e); return { bg: cs.backgroundColor, op: cs.opacity, color: cs.color, cl: e.className }; };
            const disque = (k) => { const b = d.querySelector(`[data-fa-icone-etat="${k}"]`); return b ? (b.querySelector('.vrm-fa-icone-disque') || b) : null; };
            return { prete: f(disque('prete')), attente: f(disque('attente')) }; });
          if (process.env.SONDE_CSS) console.log(JSON.stringify(await s.evaluate((d) => { const el = d.querySelector('[data-fa-icone-etat="prete"]'); const out = [];
            const parcourt = (rules) => { for (const r of rules) { if (r.cssRules && !r.selectorText) parcourt(r.cssRules); else if (r.selectorText) { try { if (el.matches(r.selectorText) && /background/.test(r.style.cssText)) out.push(r.selectorText.slice(0, 160) + ' => ' + r.style.cssText.slice(0, 120)); } catch (_) {} } } };
            for (const sh of document.styleSheets) { try { parcourt(sh.cssRules); } catch (_) {} } return out; })));
          dit(!!c7.prete && !!c7.attente && (c7.prete.bg !== c7.attente.bg || c7.prete.op !== c7.attente.op) && c7.prete.op === '1', 'C7 prête = icône pleine, en attente = icône atténuée (fond ou opacité différents)', c7);
          dit(c6.n >= 3 && c6.titre && !c6.texte.length && !c6.faux.length, `C6 chaque ligne : UN bouton icône facture (son état, ${tel ? 44 : 36} px), aucun bouton texte « Pourquoi »/« Envoyer » ; titre « Factures acheteurs »`, c6);
          const m = await mesure(o.pg); dit(m.deb <= 1 && !m.hors.length, 'K4 Factures : rien ne déborde', m);
          if (tel) { const h = await s.locator('[data-fa-ligne-geste]').first().evaluate((x) => x.getBoundingClientRect().height); dit(h >= 43.5, 'K5 le geste de rangée : 44 px au doigt', h); }
          await s.scrollIntoViewIfNeeded();
          await o.pg.screenshot({ path: path.join(SHOTS, `fpb-factures-${nom}.png`) });
          const vide = o.pg.locator('[data-factures-vide]').first();
          if (await vide.count()) { const h = await vide.evaluate((x) => x.getBoundingClientRect().height); dit(h <= 90, 'C5 « Aucune facture en attente » : une ligne, plus une grande carte vide', h); }
        });
        dit(!o.erreurs.length, 'K6 aucune erreur d’app (Factures)', o.erreurs.join(' | '));
        await o.ctx.close();
      }
      if (ETAPES.includes('D')) {
        const { b } = baseFactures({ incomplete: true });
        const journal = [];
        const o = await ouvrir(nav, { W: vue, sombre, b, url: '/?tab=ventes', dsf: DSF, api: api(journal) });
        await essaie('D', async () => {
          await o.pg.waitForTimeout(2500);
          await toutes(o.pg);
          const cel = o.pg.locator(`[data-fa-cellule][data-fa-tx="${TB}"]`).first();
          await F.celluleFacture(o.pg, TB, { tel });
          const bt = cel.locator('[data-fa-etat]').first();
          const e = await bt.getAttribute('data-fa-etat'); const mq = await bt.getAttribute('data-fa-manque'); const t = await cel.innerText();
          dit(e === 'manque' && /siret/.test(mq) && /tva_regime/.test(mq) && /Il manque : ton SIRET, ton régime de TVA/.test(t), 'D1 « Ma facture » incomplète : le bouton dit le manque exact', { e, mq, t });
          await cel.scrollIntoViewIfNeeded();
          await o.pg.screenshot({ path: path.join(SHOTS, `fpb-manque-${nom}.png`) });
          await toucher(bt);
          await o.pg.locator('[data-fp-feuille-fiche]').first().waitFor({ timeout: 10000 });
          dit(envois(journal).length === 0, 'D2 son toucher ouvre « Ma facture » ; jamais une facture incomplète envoyée');
          await o.pg.screenshot({ path: path.join(SHOTS, `fpb-manque-fiche-${nom}.png`) });
        });
        await o.ctx.close();
        const o2 = await ouvrir(nav, { W: vue, sombre, b, url: '/?tab=invoices', dsf: DSF, api: api([]) });
        await essaie('D3', async () => {
          const s = o2.pg.locator('[data-fp-a-envoyer]').first();
          await s.waitFor({ timeout: 30000 }); await o2.pg.waitForTimeout(1500);
          dit(await s.locator('[data-fp-tout-envoyer]').count() === 0 && await s.locator('[data-fp-manque-fiche]').count() === 1, 'D3 Factures : aucun geste de série, le manque dit une fois avec « Compléter ma facture »');
        });
        await o2.ctx.close();
      }
      if (ETAPES.includes('E')) {
        const { b, TA } = baseFactures();
        // Messages : la base allégée des fils des autres conversations (190 × 3 comptes : le moteur de rendu du banc tombait).
        b.rows = b.rows.filter((r) => !/_conv_\d+$/.test(r.id) || r.id.endsWith('_conv_' + CONV));
        const o = await ouvrir(nav, { W: vue, sombre, b, url: '/?tab=messages&site=vinted', dsf: DSF, api: api([]) });
        await essaie('E', async () => {
          // La rangée de la conversation (liste « V2 » : le pseudo de l'acheteur, posé par la base inventée).
          const c = o.pg.locator(`[data-conv="${CONV}"], button:has-text("camille_ex"), [role="button"]:has-text("camille_ex")`).first();
          await c.waitFor({ timeout: 30000 });
          await toucher(c);
          const f = o.pg.locator(`.vrm-chat-panel [data-fil-facture="${TA}"]`).first();
          await f.waitFor({ timeout: 15000 }); await o.pg.waitForTimeout(800);
          const e = await f.locator('[data-fa-etat]').first().getAttribute('data-fa-etat');
          dit(e === 'a-faire' && /Envoyer la facture/.test(await f.innerText()), 'E1 la conversation de la vente : « Envoyer la facture »', e);
          await o.pg.screenshot({ path: path.join(SHOTS, `fpb-conversation-${nom}.png`) });
        });
        dit(!o.erreurs.length, 'K7 aucune erreur d’app (Messages)', o.erreurs.join(' | '));
        await o.ctx.close();
      }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
