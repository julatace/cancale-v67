#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-souk-offre (ex-audit-vtools-souk ; 30 déc. : le 2e outil retiré, Julien : « on enlève tout ce qui parle de vtools ») — Souk lu comme Kops, réservé à l'offre à 20 € (21 déc., ext. 5.753 `soukcapte` `tiersoffre`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « … et Souk… l'extension doit reconnaître que c'est sur Souk,
// ça demande l'autorisation pour lire (abonnement à 20 €), et ça lit absolument tout ». Récit : docs/passation/2026-12-21-vtools-souk.md
//
// ⚠️ LES RÉPONSES DE SOUK DE CE BANC SONT SUPPOSÉES : Souk (souk.to, ex-Vintalert) ne documente aucune API. Les chemins
// (/api/transactions/orders, /attempts, /api/accounts, /api/messaging) et les champs sont INVENTÉS d'après ses écrans publics
// (Transactions → Orders / Attempts, Accounts, Messaging) pour éprouver la RÈGLE, jamais pour dire ce qu'est Souk.
// Toutes les valeurs sont inventées (dépôt public).
//   A  Souk lu (offre 20 €) : la ligne `…_achats_tiers_t4` ; une commande = un achat SEULEMENT avec son identité Vinted ;
//      les TENTATIVES (Attempts) et le flux ne sont jamais des achats, même avec un n° de transaction ; deux commandes au
//      MÊME titre et au même prix restent DEUX achats ; comptes par identifiant + photo de profil (https seule) ; aucun secret
//   B  côté app : « via Souk » (t4) ; même n° de transaction lu sur Kops ET Souk = UN achat ; même titre et même prix sous
//      deux identités différentes = DEUX achats (jamais relié par ressemblance) ; la photo du compte suit ; « pas su » = null
//   C  l'offre : Gratuit, Extension, Solo ⇒ RIEN de lu (ni script posé sur souk.to, ni ligne écrite, carte
//      « hors offre » sans demande de droit) ; offre pas sue ⇒ rien ; Pro ⇒ lu ; Kops n'est pas bridé
//   D  le refus : droit Chrome refusé pour Souk ⇒ rien de Souk ; Kops seul accordé ⇒ Kops lit, Souk non
//   E  le robot : les mêmes totaux ne sont dits qu'UNE fois ; un nombre qui change se redit
//   (suite du 21 déc., coordinateur) KOPS aussi dans Tout VRM seul (grille du 21 déc.) ; la règle du SERVEUR (sorte `kops`,
//      branche des offres finales) prime, un serveur qui ne la connaît pas (400) ⇒ la règle du plan, la même grille ;
//   F  « Allumer » du panneau ouvre la carte de l'outil de l'onglet actif (Souk), « hors offre » dite ; une page v-tools.com n'est plus lue (aucune ligne t2) ;
//   G  une réponse de Souk pas reconnue ⇒ RIEN d'écrit (pas de ligne vide « 0 achat »), le chemin gardé ici, le robot dit
//      UNE fois « Souk : forme pas reconnue » ; une forme reconnue ensuite est rangée normalement
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.   `--src dossier` : un autre arbre (preuve sur main).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-3333-4444-8555-966677778888';
const L_SOUK = `harvest_${OWNER}_achats_tiers_t4`, L_VT = `harvest_${OWNER}_achats_tiers_t2` /* (30 déc.) l'ancien outil retiré : jamais écrite */, L_KOPS = `harvest_${OWNER}_achats_tiers_t3`;
const SECRETS = ['MOTDEPASSESOUK', 'JETONSOUKBANC', '4970111122223333', 'cookie-secret-souk'];
const PHOTO = 'https://images.banc.invalid/avatar/souk-un.jpg';
const ACC1 = { id: 'acc_1', username: 'acheteur_souk_un', vinted_user_id: 51000001, avatar: PHOTO, password: 'MOTDEPASSESOUK', session_token: 'JETONSOUKBANC', cookie: 'cookie-secret-souk', status: 'active' };
const ACC2 = { id: 'acc_2', username: 'acheteur_souk_deux', vinted_user_id: 52000002, avatar: 'javascript:alert(1)', status: 'paused' };
const commande = (tx, item, x = {}) => ({ transaction_id: tx, item_id: item, title: 'Air Max banc 42', price: { amount: '60.00', currency_code: 'EUR' }, status: 'Ready for pickup',
  carrier: 'Mondial Relay', account: { username: 'acheteur_souk_un', vinted_user_id: 51000001 }, card: { number: '4970111122223333' }, ...x });
const O1 = commande(9400000001, 8400000001, { tracking_number: 'MR00000401', pickup_code: 'SK11AA', pickup_point: { name: 'Relais Souk banc' } });
const O2 = commande(9400000002, 8400000002, { title: 'Paire vue aussi sur Kops', price: { amount: '25.63', currency_code: 'EUR' }, status: 'Shipped' });
const O3_SANS = { title: 'Air Max banc 42', price: { amount: '60.00', currency_code: 'EUR' }, status: 'Pending' };
const O4_JUMELLE = commande(9400000004, 8400000004);            // MÊME titre, MÊME prix que O1 : une autre paire
const T1 = { attempt_id: 'att_1', transaction_id: 9400000091, item_id: 8400000091, title: 'Tentative échouée', price: { amount: '30.00', currency_code: 'EUR' }, attempt_status: 'failed' };
const T2 = { attempt_id: 'att_2', transaction_id: 9400000092, item_id: 8400000092, title: 'Tentative en attente de la banque', price: { amount: '41.00', currency_code: 'EUR' }, attempt_status: 'pending_3ds' };
const FEED = { item_id: 8400000093, title: 'Annonce du flux', price: { amount: '12.00', currency_code: 'EUR' } };
let O5 = null;   // une commande qui arrive plus tard (E)
const REPONSES = (u) => {
  if (/v-tools\.com\/api\/commandes/.test(u)) return { commandes: [commande(9300000777, 8300000777)] };
  if (/kops\.gg\/api\/buying\/orders/.test(u)) return { orders: [commande(9500000777, 8500000777)] };
  if (/\/api\/accounts/.test(u)) return { accounts: [ACC1, ACC2] };
  if (/\/api\/transactions\/attempts/.test(u)) return { attempts: [T1, T2] };
  if (/\/api\/feed/.test(u)) return { items: [FEED] };
  if (/\/api\/transactions\/orders/.test(u)) return { orders: [O1, O2, O3_SANS, O4_JUMELLE, ...(O5 ? [O5] : [])] };
  return {};
};
const lire = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function pageOutil(dir, { hote = 'souk.to', chemin = '/app/transactions' } = {}) {
  const posts = [], ecoutes = [], envoisRelais = [];
  const repOf = (url) => { const texte = JSON.stringify(REPONSES(url));
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o; };
  const win = { location: new URL(`https://${hote}${chemin}`), fetch: async (u) => repOf(String(u)),
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout, clearTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, posts, envoisRelais };
}
// Le fond : `plan` = ce que dit le serveur (`pro`, `solo`, `extension`, `gratuit`, null = permis sans plan, 'muet' = rien ne répond) ;
// `permis(origine)` = le droit Chrome par origine.
async function fond(dir, { plan = 'pro', permis = () => true, onglet = 'https://souk.to/app/transactions', serveur = 'actuel', kopsServeur = null } = {}) {
  const store = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 }, vrmAppareilId: '0123456789abcdef', vrmTiersMode: 'ouverture' };
  const vrm = (e) => {
    if (e.mode !== 'permis') return null;
    if (plan === 'muet') return { reseau: true };
    // La sorte `kops` : un serveur d'avant les offres finales la refuse (400 « demande ») ; le nouveau la décide
    // (`droitsDuPlan(plan).kops` : Tout VRM seul, plan null ⇒ permis), ou `kopsServeur` impose sa réponse.
    if (e.corps && e.corps.sorte === 'kops') {
      if (kopsServeur) return { status: kopsServeur.ok ? 200 : 403, body: kopsServeur };
      if (serveur === 'ancien') return { status: 400, body: { ok: false, raison: 'demande' } };
      const oui = plan === null || plan === 'pro';
      return { status: oui ? 200 : 403, body: oui ? { ok: true, plan, quota: null } : { ok: false, plan, raison: 'kops', quota: null } };
    }
    return { status: 200, body: { ok: true, plan, quota: null } };
  };
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: (o) => !!permis(o), permisAccorde: (origins) => origins.every((o) => permis(o)), store, vrm,
    onglets: [{ id: 51, url: onglet, status: 'complete' }] });
  const enr = [], dits = [], popups = [], crees = [];
  F.ctx.chrome.tabs.create = async (o) => { crees.push(o && o.url); return { id: 900 }; };
  F.ctx.chrome.tabs.query = async () => [{ id: 51, url: onglet, active: true }];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.length = 0; enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => { enr.length = 0; };
  const envoiAvant = F.ctx.chrome.tabs.sendMessage;
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'totaux') dits.push({ id, source: m.source, totaux: JSON.parse(JSON.stringify(m.totaux)) }); return envoiAvant(id, m, cb); };
  F.ctx.chrome.action.setPopup = (o, cb) => { popups.push(o && o.popup); if (typeof cb === 'function') cb(); };
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  return Object.assign(F, { allume: !!(r && r.ok), enr, dits, popups, crees });
}
const senderDe = (url) => ({ id: 'x', tab: { id: 51, url }, frameId: 0, url });
async function transmettre(F, P, url, depuis = 0) {
  const rep = [];
  for (const m of P.envoisRelais.slice(depuis)) if (['achats', 'ailleurs', 'forme', 'discussions'].includes(m.action)) rep.push(await F.envoyer(m, senderDe(url)));
  return rep;
}
async function lireSouk(F, ext, { chemin = '/app/transactions' } = {}) {
  const P = pageOutil(ext, { chemin });
  for (const u of ['https://souk.to/api/accounts', 'https://souk.to/api/transactions/orders?page=1', 'https://souk.to/api/transactions/attempts', 'https://souk.to/api/feed?account=acc_1']) await P.win.fetch(u);
  await attendre(40);
  const rep = await transmettre(F, P, `https://souk.to${chemin}`);
  return { P, rep };
}
// (24 déc., train ext 18, 5.793 `lbcvcoptionnel`) Leboncoin et Vestiaire s'enregistrent AUSSI par `registerContentScripts` (accès
// accordé) : ils ne sont pas des outils d'achat. Seuls comptent ici les motifs des outils (Kops, Souk ; v-tools.com doit rester absent).
const OUTIL_RE = /getkops\.com|v-tools\.com|kops\.gg|souk\.to/i;
// 1er janv. 2027 : hors offre, Kops a UNE carte qui dit pourquoi rien n'est rangé (`vrm-tiers-dit`) : elle seule, jamais un script qui LIT.
const carteSeule = (s) => s.id === 'vrm-tiers-dit' && JSON.stringify(s.js) === '["vrm-bilan.js"]' && s.world !== 'MAIN' && (s.matches || []).every((m) => /kops/.test(m));
const motifsDe = (F) => F.enr.filter((s) => !carteSeule(s)).flatMap((s) => s.matches || []).filter((m) => OUTIL_RE.test(m));

async function juger(ext, src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?v=' + Math.random());

  // ── A : Souk lu, offre 20 € ───────────────────────────────────────────────────
  const F = await fond(ext, { plan: 'pro' });
  ok(F.allume, 'A · l’outil ne s’allume pas avec le droit et l’offre 20 €');
  ok(motifsDe(F).includes('https://souk.to/*') && motifsDe(F).includes('https://*.souk.to/*'), 'A · scripts pas posés sur souk.to : ' + JSON.stringify(motifsDe(F)));
  const { P } = await lireSouk(F, ext);
  const L = F.lignes[L_SOUK];
  ok(L && L.type === 'achats_tiers', 'A · aucune ligne harvest_{compte VRM}_achats_tiers_t4 : ' + JSON.stringify(Object.keys(F.lignes)));
  const A = (L && L.achats) || {};
  ok(JSON.stringify(Object.keys(A).sort()) === JSON.stringify(['tx:9400000001', 'tx:9400000002', 'tx:9400000004']),
    'A · achats Souk ≠ les trois commandes à identité (tentatives, flux, sans identité écartés ; jumelles gardées) : ' + JSON.stringify(Object.keys(A)));
  const a1 = A['tx:9400000001'] || {};
  ok(a1.prixC === 6000 && a1.suivi === 'MR00000401' && a1.codeRetrait === 'SK11AA' && a1.compteId === '51000001' && (a1.items || []).join() === '8400000001', 'A · prix, suivi, code, compte ou article perdus : ' + JSON.stringify(a1));
  ok(!Object.values(A).some((r) => ['9400000091', '9400000092'].includes(String(r.tx))), 'A · une TENTATIVE rangée comme achat');
  ok(L && L.ecartes && L.ecartes['pas-un-achat'] >= 2, 'A · les tentatives ne sont pas comptées « pas un achat » : ' + JSON.stringify(L && L.ecartes));
  const C = (L && L.comptes) || {};
  ok(JSON.stringify(Object.keys(C).sort()) === JSON.stringify(['id:51000001', 'id:52000002']), 'A · comptes Souk ≠ un par identifiant : ' + JSON.stringify(C));
  ok((C['id:51000001'] || {}).photo === PHOTO && !(C['id:52000002'] || {}).photo, 'A · photo de profil perdue ou adresse non https gardée : ' + JSON.stringify(C));
  const tout = JSON.stringify(F.lignes) + JSON.stringify(F.store) + JSON.stringify(P.envoisRelais);
  ok(SECRETS.every((s) => !tout.includes(s)), 'A · un secret rangé ou sorti : ' + SECRETS.filter((s) => tout.includes(s)).join(', '));
  ok(F.j.vinted.length === 0 && !F.j.ailleurs.some((x) => /souk|vinted/.test(x.url)), 'A · une requête à Vinted ou à Souk : ' + JSON.stringify([F.j.vinted.length, F.j.ailleurs]));
  ok(!F.j.vinted.some((x) => x.methode !== 'GET'), 'A · une écriture est partie');

  // ── B : côté app ─────────────────────────────────────────────────────────────────
  const kc = await imp('kopsCapte.js');
  ok(kc.viaDeLigne(L_SOUK) === 'souk' && kc.viaDeLigne(L_KOPS) === 'kops' && kc.ligneTiersLue(L_SOUK) && !kc.ligneTiersLue(L_VT), 'B · t4 n’est pas « via Souk », ou une ligne t2 est encore lue');
  const lSouk = { id: L_SOUK, achats: A, comptes: C, ecartes: (L && L.ecartes) || {}, capturedAt: '2026-12-21T08:00:00Z' };
  const lKops = { id: L_KOPS, capturedAt: '2026-12-21T07:00:00Z', comptes: {},
    achats: { 'tx:9400000001': { cle: 'tx:9400000001', tx: '9400000001', items: ['8400000001'], titre: 'Autre titre chez Kops', prixC: 6000, devise: 'EUR', statut: 'Commande expédiée' },
      'tx:9100000077': { cle: 'tx:9100000077', tx: '9100000077', items: ['8100000077'], titre: 'Paire vue aussi sur Kops', prixC: 2563, devise: 'EUR', statut: 'Commande expédiée' } } };
  const seul = kc.achatsDeLignesTiers([lSouk]) || {};
  ok((seul['tx:9400000001'] || {}).via === 'souk', 'B · un achat lu sur Souk n’est pas « via Souk » : ' + JSON.stringify(seul['tx:9400000001']));
  const deux = kc.achatsDeLignesTiers([lKops, lSouk]) || {};
  ok(Object.keys(deux).length === 4, 'B · même n° de transaction ⇒ UN achat ; même titre + même prix sous une autre identité ⇒ DEUX : ' + JSON.stringify(Object.keys(deux)));
  ok(deux['tx:9100000077'] && deux['tx:9400000002'] && deux['tx:9400000001'] && deux['tx:9400000004'], 'B · un achat au titre jumeau a été relié par ressemblance : ' + JSON.stringify(Object.keys(deux)));
  const cks = kc.comptesDeLignesTiers([lSouk]) || [];
  const c1 = cks.find((e) => e.id === '51000001') || {};
  ok(c1.via === 'souk' && c1.photo === PHOTO, 'B · le compte Souk n’a pas sa photo ou son « via » : ' + JSON.stringify(c1));
  ok(kc.achatsDeLignesTiers(null) === null && kc.comptesDeLignesTiers(null) === null, 'B · « pas su » rendu comme « aucun »');
  const r = kc.resumeTiers([lSouk, lKops], 'souk');
  ok(r && r.achats === 3 && r.comptes === 2, 'B · le résumé Souk mélange les outils : ' + JSON.stringify(r));

  // ── C : l'offre ─────────────────────────────────────────────────────────────────
  for (const [plan, serveur] of [['gratuit', 'ancien'], ['extension', 'ancien'], ['solo', 'ancien'], ['muet', 'ancien'], ['gratuit', 'nouveau'], ['extension', 'nouveau'], ['solo', 'nouveau']]) {
    const G = await fond(ext, { plan, serveur });
    const vis = await G.ctx.tiersVisite(51, 'https://souk.to/app/transactions');
    ok(!motifsDe(G).length, `C · ${plan} (serveur ${serveur}) : scripts posés sur un outil (Kops, Souk) hors de Tout VRM : ` + JSON.stringify(motifsDe(G)));
    {
      const PK = pageOutil(ext, { hote: 'kops.gg', chemin: '/purchases' });
      await PK.win.fetch('https://kops.gg/api/buying/orders/scroll'); await attendre(30);
      const repK = [];
      for (const m of PK.envoisRelais) if (m.action === 'achats') repK.push(await G.envoyer(m, senderDe('https://kops.gg/purchases')));
      // Offre PAS SUE (serveur muet) : rien en base, gardé sur cet ordinateur seulement ; offre « non » : rien nulle part.
      const gardeK = Object.keys((((G.store || {}).vrmTiersAchats || {}).t3 || {}).achats || {}).length;
      ok(repK.length > 0 && !G.lignes[L_KOPS] && repK.every((x) => x && (plan === 'muet' ? x.garde === true && x.ecrit === false : x.code === 'offre')) && (plan === 'muet' ? gardeK > 0 : gardeK === 0), `C · ${plan} (serveur ${serveur}) : Kops lu hors de Tout VRM : ` + JSON.stringify(repK));
      const visK = await G.ctx.tiersVisite(51, 'https://kops.gg/purchases');
      ok(visK && /^offre/.test(String(visK.rien)), `C · ${plan} (serveur ${serveur}) : la visite de Kops ne dit pas « hors offre » : ` + JSON.stringify(visK));
    }
    const { rep } = await lireSouk(G, ext);
    ok(!G.lignes[L_SOUK] && !Object.keys(G.lignes).some((k) => /_tiers_t4$/.test(k)), `C · ${plan} : Souk lu hors de l’offre 20 € : ` + JSON.stringify(Object.keys(G.lignes)));
    ok(rep.length && rep.every((x) => x && x.ok === false && x.code === 'offre'), `C · ${plan} : refus pas dit « offre » : ` + JSON.stringify(rep));
    ok(vis && vis.rien === (plan === 'muet' ? 'offre-pas-su' : 'offre'), `C · ${plan} : la visite ne dit pas « hors offre » : ` + JSON.stringify(vis));
    if (plan !== 'muet') ok(G.popups.some((p) => /tiers\.html\?outil=souk&offre=non/.test(String(p))), `C · ${plan} : la carte de l’icône ne dit pas « hors offre » : ` + JSON.stringify(G.popups));
    ok(!G.j.permisRequetes.length, `C · ${plan} : un droit Chrome demandé hors offre`);
    // (30 déc.) l'ancien outil retiré : une page v-tools.com qui enverrait quand même ⇒ refusé, aucune ligne t2.
    const P2 = pageOutil(ext, { hote: 'v-tools.com', chemin: '/mes-commandes' });
    await P2.win.fetch('https://api.v-tools.com/api/commandes');
    await attendre(30);
    const repV = [];
    for (const m of P2.envoisRelais) if (m.action === 'achats') repV.push(await G.envoyer(m, senderDe('https://v-tools.com/mes-commandes')));
    ok(!G.lignes[L_VT] && repV.every((x) => x && x.ok === false), `C · ${plan} : une page v-tools.com encore lue : ` + JSON.stringify(repV));
  }
  for (const [plan, serveur] of [['pro', 'ancien'], [null, 'ancien'], ['pro', 'nouveau'], [null, 'nouveau']]) {
    const G = await fond(ext, { plan, serveur });
    await lireSouk(G, ext);
    ok(!!G.lignes[L_SOUK] && motifsDe(G).includes('https://kops.gg/*'), `C · offre ${plan === null ? 'libre (abonnement pas exigé / propriétaire)' : plan} (serveur ${serveur}) : Souk pas lu ou Kops pas posé`);
  }
  // La règle du SERVEUR prime : il dit « pas Kops » (sa sorte `kops`) ⇒ rien, même si le plan s'appelle `pro`.
  {
    const G = await fond(ext, { plan: 'pro', kopsServeur: { ok: false, plan: 'pro', raison: 'kops', quota: null } });
    await lireSouk(G, ext);
    ok(!G.lignes[L_SOUK] && !motifsDe(G).length, 'C · le serveur refuse Kops (sorte kops) : lu quand même sur le nom du plan');
    ok(G.j.vrmApi.some((x) => x.corps && x.corps.sorte === 'kops'), 'C · la sorte `kops` n’est pas demandée au serveur');
  }

  // ── D : le refus ────────────────────────────────────────────────────────────────
  {
    const kopsSeul = (o) => /kops/.test(o);
    const D = await fond(ext, { plan: 'pro', permis: kopsSeul });
    ok(!motifsDe(D).some((m) => /souk\.to|v-tools\.com/.test(m)) && motifsDe(D).includes('https://kops.gg/*'), 'D · Kops seul accordé : scripts ailleurs que sur Kops : ' + JSON.stringify(motifsDe(D)));
    const { rep } = await lireSouk(D, ext);
    ok(rep.length > 0 && !D.lignes[L_SOUK] && rep.every((x) => x && x.ok === false), 'D · droit refusé pour Souk : Souk lu quand même : ' + JSON.stringify(rep));
    const vis = await D.ctx.tiersVisite(51, 'https://souk.to/app/transactions');
    ok(vis && vis.rien !== 'permis' && D.popups.some((p) => /outil=souk/.test(String(p)) && !/offre=non/.test(String(p))), 'D · droit refusé : la carte « Lire Souk » ne s’affiche pas : ' + JSON.stringify([vis, D.popups]));
    const PK = pageOutil(ext, { hote: 'kops.gg', chemin: '/purchases' });
    await PK.win.fetch('https://kops.gg/api/buying/orders/scroll');
    await attendre(30);
    // Kops lit encore (sa forme est couverte par audit-kops-capte ; ici : il n'est pas refusé pour « eteint » ni « offre »).
    const repK = [];
    for (const m of PK.envoisRelais) if (m.action === 'achats' || m.action === 'forme') repK.push(await D.envoyer(m, senderDe('https://kops.gg/purchases')));
    ok(repK.length > 0 && !!D.lignes[L_KOPS] && !repK.some((x) => x && (x.code === 'eteint' || x.code === 'offre')), 'D · Kops refusé quand seul Kops est accordé : ' + JSON.stringify(repK));
    // 5.818 : « Kops » ne s'ouvre que sur SON propre oui (`SORTES_RESERVEES`). Un serveur qui ne connaît pas ce geste (400) ⇒ rien de rangé,
    // et la phrase dit « mets à jour », jamais « VRM ne répond pas ».
    const V = await fond(ext, { plan: 'pro', permis: kopsSeul, serveur: 'ancien' }), repV = [];
    for (const m of PK.envoisRelais) if (m.action === 'achats' || m.action === 'forme') repV.push(await V.envoyer(m, senderDe('https://kops.gg/purchases')));
    ok(repV.length > 0 && !V.lignes[L_KOPS] && repV.some((x) => x && x.ok === false && x.code === 'permis' && /reconnaît pas ce geste/.test(String(x.error))), 'D · serveur qui ne connaît pas « kops » : ' + JSON.stringify(repV));
    const R = await fond(ext, { plan: 'pro', permis: () => false });
    ok(!R.allume && !R.enr.length, 'D · aucun droit : l’outil s’allume ou pose des scripts');
    await lireSouk(R, ext);
    ok(!Object.keys(R.lignes).some((k) => /_tiers_/.test(k)), 'D · aucun droit : une ligne écrite');
  }

  // ── E : le robot dit une fois ────────────────────────────────────────────────────
  {
    const n1 = F.dits.filter((d) => d.source === 't4').length;
    ok(n1 >= 1, 'E · le robot n’a rien dit après la lecture de Souk');
    await lireSouk(F, ext);
    await lireSouk(F, ext, { chemin: '/app/accounts' });
    const n2 = F.dits.filter((d) => d.source === 't4').length;
    ok(n2 === n1, `E · les mêmes totaux redits (${n1} ⇒ ${n2}) : ` + JSON.stringify(F.dits.map((d) => d.totaux)));
    O5 = commande(9400000005, 8400000005);
    await lireSouk(F, ext);
    O5 = null;
    const n3 = F.dits.filter((d) => d.source === 't4').length;
    const der = (F.dits.filter((d) => d.source === 't4').pop() || {}).totaux || {};
    ok(n3 === n2 + 1 && der.achats === 4, 'E · un achat de plus n’est pas dit (une fois) : ' + JSON.stringify(F.dits.map((d) => d.totaux)));
  }

  // ── F : « Allumer » du panneau ───────────────────────────────────────────────────
  for (const [onglet, attendu, plan] of [['https://souk.to/app/transactions', 'tiers.html?outil=souk', 'pro'],
    ['https://souk.to/app', 'tiers.html?outil=souk&offre=non', 'extension'], ['https://www.vinted.fr/', 'tiers.html?outil=kops', 'pro']]) {
    const G = await fond(ext, { plan, onglet, permis: () => false });
    await G.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'allumer' }, { id: 'x', tab: { id: 51, url: onglet } });
    ok(G.crees.length === 1 && String(G.crees[0]).endsWith(attendu), `F · « Allumer » sur ${onglet} (${plan}) n’ouvre pas ${attendu} : ` + JSON.stringify(G.crees));
  }

  // ── G : la forme pas reconnue ────────────────────────────────────────────────────
  {
    const G = await fond(ext, { plan: 'pro' });
    const inconnu = { from: 'vrm-tiers', action: 'achats', achats: [], complements: [], comptes: [], ecartes: {}, ecartesIds: [], inconnue: '/api/transactions/orders' };
    const s = senderDe('https://souk.to/app/transactions');
    const r1 = await G.envoyer(inconnu, s); const r2 = await G.envoyer(inconnu, s);
    ok(!Object.keys(G.lignes).some((k) => /_achats_tiers_t4$/.test(k)), 'G · une forme pas reconnue écrit une ligne (« 0 achat ») : ' + JSON.stringify(Object.keys(G.lignes)));
    ok(r1 && r1.code === 'forme-inconnue' && r2 && r2.code === 'forme-inconnue', 'G · le refus ne dit pas « forme-inconnue » : ' + JSON.stringify([r1, r2]));
    const ditsF = G.dits.filter((d) => d.source === 't4' && d.totaux.formeInconnue);
    ok(ditsF.length === 1 && G.dits.filter((d) => d.source === 't4').length === 1, 'G · « Souk : forme pas reconnue » pas dit, ou dit deux fois : ' + JSON.stringify(G.dits));
    const gi = (G.store.vrmTiersFormeInconnue || {}).t4 || {};
    ok((gi.chemins || []).includes('/api/transactions/orders') && !JSON.stringify(gi).includes('9400000'), 'G · le chemin vu n’est pas gardé ici (ou une valeur l’est) : ' + JSON.stringify(gi));
    await attendre(30);
    const sv = Object.entries(G.lignes).find(([k]) => /_tiers_suivi_/.test(k));
    ok(sv && JSON.stringify(sv[1]).includes('"erreur":"forme"'), 'G · le suivi ne dit pas « forme » : ' + JSON.stringify(sv && sv[1]).slice(0, 200));
    await lireSouk(G, ext);
    ok(G.lignes[L_SOUK] && Object.keys(G.lignes[L_SOUK].achats || {}).length === 3, 'G · la forme reconnue ensuite n’est pas rangée');
  }
  return ko;
}

// La page du robot (vrm-capte.js) ne redit pas la même phrase, même longtemps après.
function jugerRobotPage(ext) {
  const ko = [];
  const src = lire(ext, 'vrm-capte.js');
  ok2(ko, /NOM_SITE[^;]*souk:\s*'Souk'/.test(src), 'E · le robot ne sait pas nommer Souk');
  ok2(ko, !/totDit[^;\n]*Date\.now\(\)\s*-/.test(src), 'E · la page redit les mêmes totaux après un délai');
  ok2(ko, /t\.formeInconnue \? T\('tot_forme'/.test(src) && /tot_forme: \{ fr: '\{o\} : forme pas reconnue'/.test(src), 'G · la page ne sait pas dire « forme pas reconnue »');
  return ko;
}
function ok2(ko, c, m) { if (!c) ko.push(m); }

const MUTATIONS = [
  ['tentatives prises pour des achats', 'tiers-forme.js', "    if (RE_CTX_PAS_ACHAT.test(ctxApi) || estTentative(o)) return { ecarte: 'pas-un-achat', tx, items };   // 5.753\n", ''],
  ['offre ignorée à la réception', 'background.js', "  if (!(await tiersOuvertPourOutil(outil.code))) { noterDiag('tiers_refuse_offre_' + tiersSiteDe(outil.code)); return { ok: false, code: 'offre' }; }\n", '', 'tous'],
  ['offre ignorée aux scripts', 'background.js', "    if (!(await tiersOuvertPourOutil(o.code))) { if ((await tiersDansOffre()).etat === 'pas-su') return null; continue; }", ''],
  ['Kops hors offre gardé quand même', 'background.js', "if (outil.nom === 'kops' && (await tiersDansOffre()).etat === 'pas-su') return tiersGarder(", "if (outil.nom === 'kops') return tiersGarder("],
  ['« pas su » vaut oui', 'background.js', "  return { etat: 'pas-su', plan: null, raison: (pm && pm.raison) || 'pas-su' };", "  return { etat: 'oui', plan: null };"],
  ['Solo dans l’offre 20 €', 'background.js', "  if (plan === 'gratuit' || plan === 'extension' || plan === 'solo') return { etat: 'non', plan };", "  if (plan === 'solo') return { etat: 'oui', plan };\n  if (plan === 'gratuit' || plan === 'extension') return { etat: 'non', plan };"],
  ['un droit pour tous les outils', 'background.js', "  const l = code ? TIERS_OUTILS.filter((o) => o.code === code || (tiersSiteDe(o.code) === 'kops' && tiersSiteDe(code) === 'kops')) : TIERS_OUTILS;", '  const l = TIERS_OUTILS;'],
  ['Kops pas bridé', 'background.js', "const TIERS_OFFRE_20 = ['t1', 't3', 't4'];", "const TIERS_OFFRE_20 = ['t4'];"],
  ['règle kops du serveur ignorée', 'background.js', "    if (pk.raison === 'kops') return { etat: 'non', plan: pk.plan || null, regle: 'kops' };\n", ''],
  ['« Allumer » toujours Kops', 'background.js', "    try { await chrome.tabs.create({ url: chrome.runtime.getURL(await tiersPageAutoriser()), active: true }); } catch (_) { return { ok: false }; }", "    try { await chrome.tabs.create({ url: chrome.runtime.getURL('tiers.html'), active: true }); } catch (_) { return { ok: false }; }"],
  ['forme inconnue écrite', 'background.js', "  if (TIERS_FORME_SUPPOSEE.includes(outil.code) && !pq.achats.length && !pq.comptes.length && !pq.complements.length && !(await tiersDejaReconnu(outil.code))) {", "  if (false) {"],
  ['forme inconnue redite', 'background.js', "    if (dits[code] === 'forme-inconnue') return null;\n", ''],
  ['phrase « forme » absente', 'vrm-capte.js', "const texte = t.formeInconnue ? T('tot_forme', { o: nomO }) : ", 'const texte = '],
  ['totaux redits', 'background.js', '    if (dits[code] === sig) return null;\n', ''],
  ['Souk vu comme Kops (app)', 'src:kopsCapte.js', "/_achats_tiers_t4$/.test(String(id || '')) ? 'souk' : ", ''],
  ['photo du compte perdue (app)', 'src:kopsCapte.js', ", ...(ph ? { photo: ph } : {})", ''],
  ['commandes Souk pas des achats', 'tiers-forme.js', " || (SOUK && !!tx && RE_CTX_ACHAT_SOUK.test(ctxApi + ' ' + ctxPage))", ''],
];

function copierArbre(ext, src) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vtsouk-'));
  const de = path.join(d, 'ext'), ds = path.join(d, 'src');
  fs.cpSync(ext, de, { recursive: true, filter: (f) => !/\.zip$/.test(f) });
  fs.cpSync(src, ds, { recursive: true });
  // les imports relatifs de src/ (../api/_lib/…) : le même voisinage
  fs.cpSync(path.join(path.dirname(src), 'api'), path.join(d, 'api'), { recursive: true });
  return { d, de, ds };
}
async function main() {
  const i = process.argv.indexOf('--src');
  const base = i > 0 ? path.resolve(process.argv[i + 1]) : RACINE;
  const ext = path.join(base, 'vinted-sync-extension'), src = path.join(base, 'src');
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, fichier, avant, apres, tous] of MUTATIONS) {
      const { d, de, ds } = copierArbre(ext, src);
      const cible = fichier.startsWith('src:') ? path.join(ds, fichier.slice(4)) : path.join(de, fichier);
      let s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(avant)) { console.log(`  ? mutation « ${nom} » : ancre introuvable`); fs.rmSync(d, { recursive: true, force: true }); continue; }
      s = tous ? s.split(avant).join(apres) : s.replace(avant, apres);
      fs.writeFileSync(cible, s);
      let ko;
      try { ko = [...(await juger(de, ds)), ...jugerRobotPage(de)]; } catch (e) { ko = ['exception : ' + (e && e.message)]; }
      fs.rmSync(d, { recursive: true, force: true });
      if (ko.length) { rouges++; console.log(`  ✓ mutation « ${nom} » ⇒ rouge (${String(ko[0]).slice(0, 140)})`); }
      else console.log(`  ✗ mutation « ${nom} » reste VERTE`);
    }
    console.log(`${rouges === MUTATIONS.length ? '✓' : '✗'} ${rouges}/${MUTATIONS.length} mutations rouges`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  let ko;
  try { ko = [...(await juger(ext, src)), ...jugerRobotPage(ext)]; } catch (e) { ko = ['exception : ' + (e && e.stack)]; }
  if (ko.length) { console.log('✗ audit-souk-offre'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-souk-offre : Souk lu par identité (tentatives et flux jamais des achats, jumelles au même titre jamais reliées), comptes et photos, « via Souk » ; Kops et Souk réservés à Tout VRM (Gratuit, Extension, Solo, pas su ⇒ rien lu, rien posé ; la sorte kops du serveur prime) ; refus ⇒ rien ; « Allumer » ouvre l’outil de l’onglet ; forme pas reconnue ⇒ rien écrit, dit une fois ; le robot dit une fois');
  process.exit(0);
}
main();
