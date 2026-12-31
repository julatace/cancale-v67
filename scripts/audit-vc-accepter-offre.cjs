// ════════════════════════════════════════════════════════════════════════════
//  VESTIAIRE : ACCEPTER / REFUSER UNE OFFRE PAR LA PAGE (30 nov. 2026, ext. 5.467.0 `vcaccepteroffre`)
//
//  Julien : « fait pareil pour vestiaire » (l'acceptation Vinted de la 5.463) — « c'est à l'extension d'aller appuyer sur
//  accepter, elle doit tout faire ».
//
//  On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs) ET le VRAI vc-offre-ui.js (le script de la page), reliés comme
//  dans Chrome (`chrome.tabs.sendMessage` → le script de l'onglet), sur une FAUSSE page vestiairecollective.com : elle dit
//  ce que vc-inject.js dirait (l'offre vue, à toi, son prix, sa conversation, le compte de la page), elle a un bouton
//  « Accepter » (et, si on le veut, une fenêtre de confirmation) et, quand on le touche, elle reçoit de « Vestiaire » TON
//  geste (`vcoffregestevu`) puis retire le bouton — ou pas. La chaîne entière, d'UN toucher (la commande de la file) à « fait » :
//
//   V1 accepté et VU à l'écran ⇒ « fait » ; un seul toucher, dans l'onglet de travail ouvert sur la conversation de l'offre
//   V2 la confirmation de Vestiaire apprise ⇒ touchée aussi ⇒ « fait »
//   V3 le bouton touché mais rien vu (ou lu sans que l'écran change) ⇒ jamais « fait » (« pas sûr ») ; jamais retouché
//   V4 l'onglet Vestiaire / la page sur un AUTRE compte ⇒ rien n'est touché, dit
//   V5 sous SON plancher ⇒ rien sans SA confirmation du chiffre exact ; avec ⇒ une fois ; un autre chiffre ⇒ non
//   V6 offre expirée / déjà tranchée ⇒ aucun bouton (règle de l'app) et rien ne part sur un vieux toucher
//   V7 double toucher ⇒ une seule action (deux commandes en même temps ; la même clé de file)
//   V8 l'offre a changé (base ou page) ⇒ rien n'est touché
//   V9 l'article est vendu sur un autre site ⇒ jamais ; « pas su » ⇒ dit, son second toucher seulement
//   V10 bouton jamais appris ⇒ le bandeau (SON clic) ; sans lui rien n'est touché ; vérification anti-robot ⇒ rien
//   V11 l'app : capacité 5.467.0, geste éteint sur une extension plus ancienne, « Accepter » exige SA confirmation
//
//  `BG_SRC=<arbre>/vinted-sync-extension/background.js PAGE_SRC=<arbre>/vinted-sync-extension/vc-offre-ui.js` : la même
//  preuve sur une autre copie (le code d'avant, une mutation). `--prouve` : chaque mutation ⇒ au moins un rouge.
//  Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = process.env.ARBRE || path.join(__dirname, '..');
// (31 déc., lancement) Leboncoin / Vestiaire cachés (PLATEFORMES_BIENTOT) : le mécanisme qui reviendra se joue INTERRUPTEUR COUPÉ
// (scripts/_sans-interrupteur.cjs, comme audit-lbcvc-optionnel) ; ce qui est caché aujourd'hui : audit-plateformes-bientot V.
const SRC = require('./_sans-interrupteur.cjs').copieSansInterrupteur(process.env.BG_SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js'));
const PAGE_SRC = process.env.PAGE_SRC || path.join(RACINE, 'vinted-sync-extension', 'vc-offre-ui.js');

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 700) : '')); } };
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

const MOI = '11112222', AUTRE = '55556666', ACH = '33334444', ART = '66668888', NEGO = '170000001';
const CONV = ACH + '-' + ART;
const EXPIRE = () => new Date(Date.now() + 7 * 864e5).toISOString().replace(/\.\d{3}Z$/, 'Z');
const SIG = { accepter: { tag: 'button', texte: 'accepter', dialogue: false }, refuser: { tag: 'button', texte: 'refuser', dialogue: false }, confirmer: { tag: 'button', texte: 'confirmer', dialogue: true } };

// ── La FAUSSE page vestiairecollective.com, avec le VRAI vc-offre-ui.js ──────────────────────────────────────────
function fairePage(store, onglets, opts) {
  const P = Object.assign({ vue: true, aToi: true, offreCents: 20000, produit: ART, conv: CONV, moi: MOI, mode: 'ok', avecDialogue: false, captcha: false, ambigu: false }, opts || {});
  P.boutonA = true; P.boutonR = true; P.dialogue = false; P.clics = []; P.href = 'https://fr.vestiairecollective.com/';
  const t0 = Date.now(), ECHELLE = 200;
  const ecoutes = [];
  const win = {};
  // Un message de la page est remis AVANT toute minuterie (microtâche) : la page attend la RÉPONSE de son monde MAIN, pas une
  //   course entre deux `setTimeout(0)` et son délai de 3 s (15 ms ici) — sur un runner chargé, le délai gagnait 1 fois sur 3
  //   (« conv-inconnue », V1/V1b rouges au hasard ; CLAUDE.md §6.5). Rien ne change pour une page qui ne répond pas.
  const remettre = process.env.VC_COURSE_ANCIENNE === '1' ? (fn, ms) => setTimeout(fn, ms) : (fn) => queueMicrotask(fn);   // (--prouve : l'ancienne course)
  const poster = (d) => { const c = copie(d); remettre(() => { for (const f of ecoutes.slice()) { try { f({ source: win, data: c }); } catch (_) {} } }, 0); };
  Object.assign(win, { postMessage: poster, addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } });
  win.top = win;
  const post = (x) => poster(Object.assign({ __tag: 'CANCALE_VC' }, x));
  // Ce que vc-inject.js (monde MAIN) répond : CE que la page a lu de CETTE offre.
  ecoutes.push((ev) => { const d = ev.data; if (!d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'offreetat') return;
    const vue = P.vue && d.nego === NEGO;
    post({ kind: 'vcoffreetat', jeton: d.jeton, nego: d.nego, vue, aToi: vue && P.aToi, offreCents: vue ? P.offreCents : null, produit: vue ? P.produit : '', conv: vue ? P.conv : '', moi: P.moi }); });
  const valider = (action) => {
    P.dialogue = false;
    if (P.mode === 'pasvu') return;
    // Vestiaire répond juste APRÈS le toucher (microtâche, avant toute minuterie) : l'horloge de la page va 200 fois plus vite,
    //   un `setTimeout(5)` laissait son délai de preuve (6 s = 30 ms) expirer d'abord sur un runner chargé (V1 « pas-vu »).
    remettre(() => {
      post({ kind: 'vcoffregestevu', nego: NEGO, action });
      if (P.mode === 'lu-ecran-pareil') return;     // Vestiaire l'a dit, mais l'écran ne change pas
      P.aToi = false; P.boutonA = false; P.boutonR = false;
    }, 5);
  };
  const bouton = (k) => ({ k, click() { P.clics.push(k); if (k === 'confirmer') valider(P.geste === 'refuser' ? 'decline' : 'accept'); else { P.geste = k; if (P.avecDialogue) P.dialogue = true; else valider(k === 'accepter' ? 'accept' : 'decline'); } },
    scrollIntoView() {}, closest() { return null; }, getBoundingClientRect: () => ({ width: 100, height: 40, top: 10, left: 10, bottom: 50, right: 110 }) });
  const EL = { accepter: bouton('accepter'), refuser: bouton('refuser'), confirmer: bouton('confirmer') };
  const doc = { addEventListener() {}, querySelectorAll(sel) {
    if (/iframe/.test(sel)) return P.captcha ? [{ src: 'https://geo.captcha-delivery.com/x', getBoundingClientRect: () => ({ width: 400, height: 300, top: 0, left: 0, bottom: 300, right: 400 }) }] : [];
    if (/dialog/.test(sel)) return P.dialogue ? [{ closest: () => null, getBoundingClientRect: () => ({ width: 300, height: 200 }) }] : [];
    return []; } };
  const appris = { signature: () => null, trouver(sig) {
    if (P.ambigu) return { el: null, ambigu: true };
    const k = sig && sig.texte;
    if (k === 'accepter') return P.boutonA ? { el: EL.accepter } : { el: null };
    if (k === 'refuser') return P.boutonR ? { el: EL.refuser } : { el: null };
    if (k === 'confirmer') return P.dialogue ? { el: EL.confirmer } : { el: null };
    return { el: null }; } };
  let ecouteur = null;
  const ctx = { window: win, document: doc, innerHeight: 800, innerWidth: 1200, console: { log() {}, warn() {}, error() {} },
    // Le temps de la page passe 200 fois plus vite (horloge ET minuteries, ensemble) : 15 s d'attente = 75 ms.
    setTimeout: (fn, ms) => setTimeout(fn, Math.ceil(Math.max(0, Number(ms) || 0) / ECHELLE)), clearTimeout,
    Date: class extends Date { static now() { return t0 + (Date.now() - t0) * ECHELLE; } }, URL, JSON, Math, Map, Set, Promise, Number, String, Object, Array,
    self: { crypto: { randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0') } },
    crypto: { randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0') },
    __vrmAppris: appris,
    // 17 déc. (5.677) : les scripts isolés de Vestiaire parlent par le canal privé de vc.js (`__vrmCanalVc`) — servi ici sur le même bus.
    __vrmCanalVc: Object.freeze({ ecouter: (f) => { ecoutes.push(f); }, envoyer: (m) => { poster(m); return true; }, pret: () => true }),
    chrome: { runtime: { id: 'x', lastError: null, onMessage: { addListener(f) { ecouteur = f; } }, sendMessage(m, cb) { (P.appris = P.appris || []).push(m); if (cb) cb(); } }, storage: store } };
  Object.defineProperty(ctx, 'location', { get: () => { const u = new URL(P.href); return { href: P.href, hostname: u.hostname, origin: u.origin, pathname: u.pathname }; } });
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  if (fs.existsSync(PAGE_SRC)) vm.runInContext(fs.readFileSync(PAGE_SRC, 'utf8'), ctx, { filename: 'vc-offre-ui.js' });
  P.envoyer = (tabId, m) => new Promise((res) => {
    const t = onglets.find((o) => o.id === tabId);
    if (!t || !/vestiairecollective\.com/.test(String(t.url)) || !ecouteur) { res(undefined); return; }
    P.href = String(t.url);
    (P.ordres = P.ordres || []).push(copie(m));
    const r = ecouteur(m, { id: 'x' }, res);
    if (r !== true) res(undefined);
  });
  return P;
}

// ── Le monde : la base, le fond, la page ──────────────────────────────────────────────────────────────────────
function monde(o = {}) {
  const offre = Object.assign({ id: NEGO, produit: ART, compte: MOI, ouverte: true, fermee: false, acceptee: false, aToi: true, titre: 'Baskets inventées', photo: '', lien: '',
    offre: 20000, net: 16000, initial: 24900, min: 17500, expire: EXPIRE(), dernier: { action: 'offer', par: 'acheteur', cents: 20000, at: '2026-11-30T08:00:00Z' }, evenements: [] }, o.offre || {});
  const main = {};
  if (o.liste !== null) main.vrm_retirer_partout = Object.assign({ v: 1, at: Date.now(), items: [], complet: true }, o.liste || {});
  if (o.mini) main.vrm_articles_sites = { ['Vestiaire:' + ART]: { min: o.mini } };
  const el = {};
  if (o.appris !== false) { el['vestiaire:vc-offre-accepter'] = { sig: SIG.accepter, confirme: true, at: Date.now() }; el['vestiaire:vc-offre-refuser'] = { sig: SIG.refuser, confirme: true, at: Date.now() }; }
  if (o.confirmationApprise) el['vestiaire:vc-offre-confirmer'] = { sig: SIG.confirmer, confirme: true, at: Date.now() };
  const store = { vrmVcOnglets: { 7: { compte: o.compteOnglet || MOI } }, vrmVcOffreConv: { [NEGO]: { conv: CONV, at: Date.now() } }, vrmAppris: { v: 1, el } };
  const onglets = [{ id: 7, url: 'https://fr.vestiairecollective.com/my-account/', status: 'complete', windowId: 1, index: 0 }];
  const f = faireFond({ src: SRC, store, onglets, lignes: { vc_offres: { v: 1, offres: { ['n' + NEGO]: offre } }, main } });
  const P = fairePage(f.ctx.chrome.storage.local, onglets, o.page);
  f.P = P;
  f.ctx.chrome.tabs.sendMessage = (id, m) => P.envoyer(id, m);
  // Les attentes longues du fond (attendre la page) restent longues ; les autres, comme le banc (2 ms).
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 5000 ? 8000 : Math.min(ms || 0, 2));
  if (o.bandeau) f.ctx.__vrmAppris = { apprendre: async () => o.bandeau() };
  f.app = (args = {}) => f.ctx.distanceExecuter({ site: 'vestiaire', geste: 'offre', compte: MOI, args: Object.assign({ nego: NEGO, geste: 'accepter', vuC: 20000 }, args) }, {});
  f.touches = () => P.clics.filter((k) => k === 'accepter' || k === 'refuser').length;
  return f;
}
async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }
const ouvert = (f) => (f.j.ongletsCrees || []).concat(f.j.navigations || []).map((x) => x.url);

(async () => {
  await essai('V1', async () => {
    const f = monde();
    const i = await f.app();
    const urls = ouvert(f);
    dit(i && i.etat === 'fait' && f.touches() === 1 && f.P.clics.join() === 'accepter',
      'V1 un toucher ⇒ l’extension touche « Accepter » de la page, le VOIT accepté ⇒ « fait », un seul toucher', JSON.stringify({ i, clics: f.P.clics, ordres: (f.P.ordres || []).length }));
    dit(urls.length === 1 && urls[0].includes(CONV) && (f.j.ongletsOptions || [])[0] && f.j.ongletsOptions[0].active === false,
      'V1b l’onglet de travail (en arrière-plan) s’ouvre sur la conversation de CETTE offre, par son identité', JSON.stringify({ urls, o: f.j.ongletsOptions }));
    const g = monde();
    const r = await g.app({ geste: 'refuser' });
    dit(r && r.etat === 'fait' && g.P.clics.join() === 'refuser', 'V1c « Refuser » : même chemin, touché et vu refusé ⇒ « fait »', JSON.stringify({ r, c: g.P.clics }));
  });
  await essai('V2', async () => {
    const f = monde({ confirmationApprise: true, page: { avecDialogue: true } });
    const i = await f.app();
    dit(i && i.etat === 'fait' && f.P.clics.join() === 'accepter,confirmer', 'V2 Vestiaire demande confirmation : la confirmation apprise est touchée, puis vue ⇒ « fait »', JSON.stringify({ i, c: f.P.clics }));
    const g = monde({ page: { avecDialogue: true }, bandeau: () => ({ ok: true, sig: SIG.confirmer, confirme: true }) });
    const j = await g.app();
    dit(j && j.etat === 'fait' && g.P.clics.join() === 'accepter,confirmer', 'V2b confirmation jamais vue : SON clic la désigne (bandeau, « Oui »), puis VRM la touche ⇒ « fait »', JSON.stringify({ j, c: g.P.clics }));
  });
  await essai('V3', async () => {
    const f = monde({ page: { mode: 'pasvu' } });
    const i = await f.app();
    dit(i && i.etat === 'incertain' && f.touches() === 1, 'V3 touché mais rien vu ⇒ « pas sûr », jamais « fait »', JSON.stringify({ i, c: f.P.clics }));
    const i2 = await f.app();
    dit(i2 && i2.etat !== 'fait' && f.touches() === 1, 'V3b un nouveau toucher ne retouche pas l’offre (déjà tentée)', JSON.stringify(i2));
    const g = monde({ page: { mode: 'lu-ecran-pareil' } });
    const j = await g.app();
    dit(j && j.etat === 'incertain', 'V3c Vestiaire l’a dit mais l’écran montre encore le bouton ⇒ « pas sûr »', JSON.stringify(j));
  });
  await essai('V4', async () => {
    const f = monde({ compteOnglet: AUTRE });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.touches() === 0 && i.etat === 'attendre', 'V4 l’onglet Vestiaire est sur un AUTRE compte ⇒ rien n’est touché, la commande attend le bon compte', JSON.stringify(i));
    const g = monde({ page: { moi: AUTRE } });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.touches() === 0 && /autre-compte/.test(String(j.code)), 'V4b la page ouverte est sur un autre compte ⇒ rien n’est touché, dit', JSON.stringify(j));
  });
  await essai('V5', async () => {
    const f = monde({ mini: 250 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && f.touches() === 0, 'V5 200 € sous SON plancher (250 €) sans sa confirmation du chiffre ⇒ rien n’est touché, la garde le dit', JSON.stringify(i));
    const i2 = await f.app({ confirmeC: 20000 });
    dit(i2 && i2.etat === 'fait' && f.touches() === 1, 'V5b SA confirmation de 200,00 € ⇒ touché, une fois', JSON.stringify(i2));
    const g = monde({ mini: 250 });
    const i3 = await g.app({ confirmeC: 19900 });
    dit(i3 && i3.etat !== 'fait' && g.touches() === 0, 'V5c la confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
  });
  await essai('V6', async () => {
    const A = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'offresVestiaire.js')).href);
    const t = Date.now();
    const lig = (o) => ({ offres: { n1: Object.assign({ id: '170000009', produit: ART, compte: MOI, ouverte: true, aToi: true, offre: 20000, initial: 24900, dernier: { action: 'offer', par: 'acheteur', cents: 20000, at: '2026-11-30T08:00:00Z' } }, o) } });
    const exp = A.offresVestiaire(lig({ expire: new Date(t - 60000).toISOString() }), t);
    const rep = A.offresVestiaire(lig({ aToi: false, ouverte: false, fermee: true, acceptee: true, dernier: { action: 'accept', par: 'vendeur', cents: 20000, at: '2026-11-30T09:00:00Z' } }), t);
    dit(exp.aTrancher.length === 0 && rep.aTrancher.length === 0, 'V6 une offre expirée ou déjà acceptée n’a aucun bouton (elle n’est pas « à trancher »)', JSON.stringify({ exp: exp.aTrancher.length, rep: rep.aTrancher.length }));
    const f = monde({ offre: { expire: new Date(Date.now() - 60000).toISOString() } });
    const i = await f.app();
    const g = monde({ offre: { aToi: false } });
    const j = await g.app();
    dit(i && i.etat === 'refuse' && j && j.etat === 'refuse' && f.touches() + g.touches() === 0, 'V6b un vieux toucher sur une offre expirée / plus à toi ⇒ rien n’est touché', JSON.stringify({ i, j }));
    const h = monde({ page: { aToi: false } });
    const k = await h.app();
    dit(k && k.etat !== 'fait' && h.touches() === 0, 'V6c la PAGE dit que l’offre n’attend plus ⇒ rien n’est touché', JSON.stringify(k));
  });
  await essai('V7', async () => {
    const f = monde();
    const [x, y] = await Promise.all([f.app(), f.app()]);
    dit(f.touches() === 1 && [x, y].filter((z) => z && z.etat === 'fait').length === 1, 'V7 deux commandes dans le même instant ⇒ un seul toucher', JSON.stringify([x, y]));
    const z = await f.app();
    dit(z && z.etat !== 'fait' && f.touches() === 1, 'V7b la même commande rejouée plus tard ne retouche rien', JSON.stringify(z));
    const C = f.ctx.adistCommande, E = f.ctx.adistEmpreinte;
    const cmd = (at, conf) => { const d = { v: 1, geste: 'offre', site: 'vestiaire', compte: MOI, args: { nego: NEGO, geste: 'accepter', vuC: 20000 }, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: at, confirme: conf }; d.empreinte = E(d); return C(d); };
    const a = cmd('2026-11-30T10:00:00Z', true), b = cmd('2026-11-30T10:00:01Z', true), s = cmd('2026-11-30T10:00:02Z', undefined);
    dit(a && b && !a.refus && a.cle === b.cle && s && s.refus === 'confirmation', 'V7c deux touchers = la MÊME clé de file ; sans SA confirmation, « accepter » est refusé', JSON.stringify({ a, b, s }));
  });
  await essai('V8', async () => {
    const f = monde();
    const i = await f.app({ vuC: 19000 });
    dit(i && i.etat !== 'fait' && f.touches() === 0, 'V8 il a vu 190 €, l’offre lue est de 200 € ⇒ rien n’est touché', JSON.stringify(i));
    const g = monde({ page: { offreCents: 21000 } });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.touches() === 0 && /offre-changee/.test(String(j.code)), 'V8b la page montre une autre offre (210 €) ⇒ rien n’est touché, dit', JSON.stringify(j));
  });
  await essai('V9', async () => {
    const f = monde({ liste: { items: [{ site: 'vestiaire', id: ART, compte: MOI, num: '12', venduSur: 'Vinted' }] } });
    const i = await f.app({ avisVu: true });
    dit(i && i.etat === 'refuse' && f.touches() === 0, 'V9 l’article est vendu sur un autre site ⇒ jamais, même « vérifié »', JSON.stringify(i));
    const g = monde({ liste: null });
    const j = await g.app();
    dit(j && j.etat === 'refuse' && j.code === 'avis' && g.touches() === 0, 'V9b les autres sites pas vérifiés ⇒ dit, rien n’est touché', JSON.stringify(j));
    const k = await g.app({ avisVu: true });
    dit(k && k.etat === 'fait' && g.touches() === 1, 'V9c … SON second toucher (« J’ai vérifié ») ⇒ touché, vu', JSON.stringify(k));
  });
  await essai('V10', async () => {
    const f = monde({ appris: false });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.touches() === 0 && /pas-appris/.test(String(i.code)), 'V10 bouton jamais appris, personne au bandeau ⇒ rien n’est touché, dit', JSON.stringify(i));
    const g = monde({ appris: false, bandeau: () => ({ ok: true, sig: SIG.accepter, confirme: true }) });
    const j = await g.app();
    dit(j && j.etat === 'fait' && g.touches() === 1, 'V10b SON clic désigne le bouton (bandeau, « Oui ») ⇒ VRM le touche, vu ⇒ « fait »', JSON.stringify(j));
    const h = monde({ page: { captcha: true } });
    const k = await h.app();
    dit(k && k.etat !== 'fait' && h.touches() === 0, 'V10c une vérification anti-robot visible ⇒ rien n’est touché', JSON.stringify(k));
    const m = monde({ page: { ambigu: true } });
    const l = await m.app();
    dit(l && l.etat !== 'fait' && m.touches() === 0, 'V10d deux boutons pareils ⇒ VRM ne choisit pas, rien n’est touché', JSON.stringify(l));
  });
  await essai('V12', async () => {
    const f = monde({ page: { vue: false } });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.touches() === 0 && /conv-inconnue/.test(String(i.code)) && !(f.j.ongletsCrees || []).length,
      'V12 son onglet Vestiaire n’a pas lu cette offre (conversation pas sue) ⇒ aucun onglet ouvert au hasard, rien n’est touché, dit', JSON.stringify(i));
  });
  await essai('V11', async () => {
    const appTxt = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    dit(/vcaccepteroffre:\s*'5\.467\.0'/.test(appTxt), 'V11 EXT_CAPACITES.vcaccepteroffre = 5.467.0');
    const PA = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'agir', 'peutAgir.js')).href);
    const g = PA.GESTES_AGIR && PA.GESTES_AGIR.vestiaire && PA.GESTES_AGIR.vestiaire.accepter;
    dit(!!g && g.cap === 'vcaccepteroffre' && g.dist === 'offre' && g.distCap === 'vcaccepteroffre', 'V11b le geste « accepter » de Vestiaire exige la capacité de la 5.467.0', JSON.stringify(g));
    const jsx = fs.readFileSync(path.join(RACINE, 'src', 'OffresVestiaire.jsx'), 'utf8');
    dit(/geste: 'accepter', distGeste: 'offre'/.test(jsx) && /confirme: geste === 'accepter'/.test(jsx), 'V11c la carte envoie « accepter » par la porte (geste à capacité), avec SA confirmation');
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-vc-accepter-offre : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko ? 1 : 0);
})();

// Chaque mutation réaffaiblit la règle dans une copie : l'audit DOIT devenir rouge.
async function prouver() {
  const bg = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
  const pg = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'vc-offre-ui.js'), 'utf8');
  const M = [
    ['page-croit-le-clic', 'page', "      if (p.vu) return { ok: true, statut: 200, confirme: true, parti: true };\n      if (verificationVisible())", "      return { ok: true, statut: 200, confirme: true, parti: true };\n      if (verificationVisible())"],
    ['ecran-ignore', 'page', 'if (et && et.vue && !et.aToi && !b.el) return { vu: true };', 'if (et && et.vue) return { vu: true };'],
    ['page-compte', 'page', "if (msg.compte && String(msg.compte) !== et.moi) return { ok: true, statut: 0, erreur: 'autre-compte' };", ''],
    ['page-prix', 'page', "if (Number.isInteger(msg.offreCents) && et.offreCents !== msg.offreCents) return", 'if (false) return'],
    // (la garde de l'acceptation : la contre-offre porte la même ligne plus haut — on vise celle qui suit « accepter »)
    ['sans-garde-prix', 'bg', "prixC: offreC != null ? offreC : Na", null, (src) => { const i = src.indexOf("prixC: offreC != null ? offreC : Na"); const de = '      if (!gp.ok) { const g = gp.garde || {}; return { accepte: false'; const j = src.indexOf(de, i); return j < 0 ? null : src.slice(0, j) + '      if (false) { const g = gp.garde || {}; return { accepte: false' + src.slice(j + de.length); }],
    ['vendue-ignoree', 'bg', "      if (av && av.bloque) return { accepte: false, code: 'vendue-ailleurs', raison: av.texte };", ''],
    ['une-fois-oubliee', 'bg', "    if (deja && Date.now() - Number(deja.at || 0) < VC_OFFRE_FAIT_MS && geste !== 'contre') return", "    if (false && geste !== 'contre') return"],
    ['prix-vu-ignore', 'bg', "    if (vuC != null && offreC !== vuC) return { accepte: false, code: 'offre-changee'", "    if (false) return { accepte: false, code: 'offre-changee'"],
    ['incertain-fait', 'bg', "    noterDiag('vc_offre_ui_pas_vu');\n    return { accepte: true, pasVu: true, raison:", "    noterDiag('vc_offre_ui_pas_vu');\n    return { accepte: true, pasVu: false, raison:"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vc-accepter-'));
  let bien = true;
  for (const [nom, quoi, de, vers, fn] of M) {
    const src = quoi === 'bg' ? bg : pg;
    const mute = !src.includes(de) ? null : fn ? fn(src) : src.replace(de, vers);
    if (mute == null) { console.log('❌ mutation ' + nom + ' : motif introuvable'); bien = false; continue; }
    const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, mute);
    const env = Object.assign({}, process.env, { SILENCE: '1' }, quoi === 'bg' ? { BG_SRC: p } : { PAGE_SRC: p });
    const r = cp.spawnSync(process.execPath, [__filename], { env, encoding: 'utf8', timeout: 600000 });
    console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`);
    if (r.status === 0) bien = false;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  // La course aux minuteries (V1/V1b rouges 1 fois sur 3 en CI) : sous une boucle chargée, l'audit d'aujourd'hui reste vert ;
  //   l'ancienne remise des messages (`setTimeout`) y devient rouge.
  const charge = ['-r', path.join(__dirname, '_charge-boucle.cjs'), __filename];
  for (const [nom, env, attendu] of [['sous-charge', {}, 0], ['course-minuterie', { VC_COURSE_ANCIENNE: '1' }, 1]]) {
    const r = cp.spawnSync(process.execPath, charge, { env: Object.assign({}, process.env, { SILENCE: '1' }, env), encoding: 'utf8', timeout: 600000 });
    const bon = attendu === 0 ? r.status === 0 : r.status !== 0;
    console.log(`${bon ? '✅' : '❌'} ${nom === 'sous-charge' ? 'boucle chargée ⇒ ' + (r.status === 0 ? 'vert' : 'ROUGE') : 'mutation ' + nom + ' ⇒ ' + (r.status !== 0 ? 'rouge' : 'VERT')}`);
    if (!bon) bien = false;
  }
  if (!bien) process.exit(1);
}
