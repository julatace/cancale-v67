// ════════════════════════════════════════════════════════════════════════════
//  VESTIAIRE : SUPPRIMER UNE ANNONCE, SUR SON CLIC CONFIRMÉ (4 déc. 2026, ext. 5.539.0 `vcsupprime`, chantier F7)
//
//  On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs) ET le VRAI vc-suppr-ui.js (le script de la page), reliés comme
//  dans Chrome (`chrome.tabs.sendMessage` → le script de l'onglet), sur une FAUSSE page vestiairecollective.com : elle dit
//  le compte ouvert (ce que vc-inject.js répond à `moietat`), elle a un bouton « Supprimer » (et, si on le veut, une
//  fenêtre de confirmation) et, quand on le touche, elle reçoit de « Vestiaire » la suppression de CE produit
//  (`vcsupprimevu`) — ou pas. Ce qui doit rester vrai (§3 : « supprimer passe toujours par son clic ») :
//
//   S1 jamais appris de SA suppression à la main ⇒ rien n'est touché, même confirmé ; le geste à faire est dit
//   S2 sans SA confirmation « sans retour » ⇒ le fond rend la confirmation (irréversible), rien n'est touché
//   S3 confirmé ⇒ la page de CETTE annonce s'ouvre (onglet de travail en arrière-plan), UN toucher, VU supprimée ⇒ « fait »
//   S4 jamais deux fois : un second toucher ne retouche rien
//   S5 la confirmation de Vestiaire apprise ⇒ touchée aussi ⇒ « fait »
//   S6 touché mais rien vu ⇒ « pas sûr » (jamais « fait »), jamais retouché
//   S7 la page est sur un AUTRE compte, ou l'onglet Vestiaire l'est ⇒ rien n'est touché, dit
//   S8 contrôle anti-robot visible ⇒ rien n'est touché, pause posée
//   S9 annonce inconnue (pas dans vc_listings) ⇒ rien
//   S10 deux touchers au même instant ⇒ une seule suppression
//   S11 l'apprentissage : une adresse sans le produit n'apprend rien (dit) ; avec ⇒ appris (oui/non en base, aucune signature)
//   S12 le panneau : le premier envoi ne porte PAS « sans retour » ; seul « Oui » (la confirmation affichée) le porte
//
//  `BG_SRC=… PAGE_SRC=… BADGE_SRC=…` : la même preuve sur une autre copie (le code d'avant, une mutation).
//  `--prouve` : chaque garde réaffaiblie ⇒ au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = process.env.ARBRE || path.join(__dirname, '..');
const SRC = process.env.BG_SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const PAGE_SRC = process.env.PAGE_SRC || path.join(RACINE, 'vinted-sync-extension', 'vc-suppr-ui.js');
const BADGE_SRC = process.env.BADGE_SRC || path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['pasApprisPasse', 'BG_SRC', "  if (!et.appris) return { accepte: false, code: 'pas-appris', raison: RAISONS_SUPPR_VC['pas-appris'] };\n", ''],
    ['sansConfirmation', 'BG_SRC', '  if (msg.sansRetour !== true) {\n    const t = String(msg.titre', '  if (false) {\n    const t = String(msg.titre'],
    ['deuxFois', 'BG_SRC', "  if (deja && Date.now() - Number(deja.at || 0) < VC_SUPPR_FAIT_MS) return { accepte: false, code: 'deja', raison: RAISONS_SUPPR_VC.deja };\n", ''],
    ['incertainOublie', 'BG_SRC', "    try { await noter('incertain'); } catch (_) {}\n    noterDiag('vc_suppr_ui_pas_vu');", "    try { await noter(null); } catch (_) {}\n    noterDiag('vc_suppr_ui_pas_vu');"],
    ['compteDeLaPage', 'PAGE_SRC', "      if (msg.compte && String(msg.compte) !== m) return { ok: true, statut: 0, erreur: 'autre-compte' };\n", ''],
    ['sansPreuve', 'PAGE_SRC', "      if (await preuve(produit, t0, msg.confirmation ? 15000 : 8000)) return", "      if (await preuve(produit, t0, msg.confirmation ? 15000 : 8000) || true) return"],
    ['robotIgnore', 'PAGE_SRC', '  function verificationVisible() {\n', '  function verificationVisible() { return false;\n'],
    ['adresseSansProduit', 'BG_SRC', "  if (!a) { try { await chrome.storage.local.set({ [VC_SUPPR_ESSAI]: { at: Date.now(), raison: 'adresse' } }); } catch (_) {} noterDiag('vc_suppr_ui_sans_adresse'); return false; }\n", "  if (!a) return !!(await retenirAppris('vestiaire', 'vc-supprimer', m.bouton, true));\n"],
    ['panneauSansRetourDabord', 'BADGE_SRC', "action: actionSupprimer6(), id: ids[0], numero: x.num || '', titre: x.titre || '', confirme: true }", "action: actionSupprimer6(), id: ids[0], numero: x.num || '', titre: x.titre || '', confirme: true, sansRetour: true }"],
  ];
  const FICH = { BG_SRC: SRC, PAGE_SRC, BADGE_SRC };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vc-supprimer-prouve-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    const txt = fs.readFileSync(FICH[cle], 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    const f = path.join(tmp, nom + '-' + path.basename(FICH[cle]));
    fs.writeFileSync(f, txt.replace(avant, apres));
    const r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 300000, env: Object.assign({}, process.env, { [cle]: f, SILENCE: '1' }) });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const bon = r.status !== 0 && rouges > 0;
    if (!bon) tous = false;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${bon ? '' : ' — LA GARDE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque garde réaffaiblie fait rougir l’audit' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 700) : '')); } };
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

const MOI = '11112222', AUTRE = '55556666', ART = '66668888', ART2 = '66668899';
const SIG = { supprimer: { tag: 'button', texte: 'supprimer', dialogue: false }, confirmer: { tag: 'button', texte: 'confirmer', dialogue: true } };
const ADRESSE = { modele: '/items/{produit}/edit', hote: 'fr.vestiairecollective.com' };

// ── La FAUSSE page vestiairecollective.com, avec le VRAI vc-suppr-ui.js ──────────────────────────────────────────
function fairePage(store, onglets, opts) {
  const P = Object.assign({ moi: MOI, mode: 'ok', avecDialogue: false, captcha: false, ambigu: false }, opts || {});
  P.bouton = true; P.dialogue = false; P.clics = []; P.href = 'https://fr.vestiairecollective.com/';
  const t0 = Date.now(), ECHELLE = 200;
  const ecoutes = [];
  const win = {};
  const poster = (d) => { const c = copie(d); setTimeout(() => { for (const f of ecoutes.slice()) { try { f({ source: win, data: c }); } catch (_) {} } }, 0); };
  Object.assign(win, { postMessage: poster, addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } });
  win.top = win;
  const post = (x) => poster(Object.assign({ __tag: 'CANCALE_VC' }, x));
  // Ce que vc-inject.js (monde MAIN) répond : le compte ouvert dans CETTE page.
  ecoutes.push((ev) => { const d = ev.data; if (!d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'moietat') return; post({ kind: 'vcmoietat', jeton: d.jeton, moi: P.moi }); });
  const produitIci = () => { const m = /\/items\/(\d+)\//.exec(P.href); return m ? m[1] : ''; };
  const supprimee = () => {
    P.dialogue = false;
    if (P.mode === 'pasvu') return;
    setTimeout(() => { post({ kind: 'vcsupprimevu', produit: produitIci(), methode: 'DELETE', chemin: '/products/{n}' }); P.bouton = false; }, 5);
  };
  const bouton = (k) => ({ k, click() { P.clics.push(k); if (k === 'confirmer') supprimee(); else if (P.avecDialogue) P.dialogue = true; else supprimee(); },
    scrollIntoView() {}, closest() { return null; }, getBoundingClientRect: () => ({ width: 100, height: 40, top: 10, left: 10, bottom: 50, right: 110 }) });
  const EL = { supprimer: bouton('supprimer'), confirmer: bouton('confirmer') };
  const doc = { addEventListener() {}, querySelectorAll(sel) {
    if (/iframe/.test(sel)) return P.captcha ? [{ src: 'https://geo.captcha-delivery.com/x', getBoundingClientRect: () => ({ width: 400, height: 300, top: 0, left: 0, bottom: 300, right: 400 }) }] : [];
    if (/dialog/.test(sel)) return P.dialogue ? [{ closest: () => null, getBoundingClientRect: () => ({ width: 300, height: 200 }) }] : [];
    return []; } };
  const appris = { signature: () => null, trouver(sig) {
    if (P.ambigu) return { el: null, ambigu: true };
    const k = sig && sig.texte;
    if (k === 'supprimer') return P.bouton ? { el: EL.supprimer } : { el: null };
    if (k === 'confirmer') return P.dialogue ? { el: EL.confirmer } : { el: null };
    return { el: null }; } };
  let ecouteur = null;
  const ctx = { window: win, document: doc, innerHeight: 800, innerWidth: 1200, console: { log() {}, warn() {}, error() {} },
    setTimeout: (fn, ms) => setTimeout(fn, Math.ceil(Math.max(0, Number(ms) || 0) / ECHELLE)), clearTimeout,
    Date: class extends Date { static now() { return t0 + (Date.now() - t0) * ECHELLE; } }, URL, JSON, Math, Map, Set, Promise, Number, String, Object, Array,
    self: { crypto: { randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0') } },
    crypto: { randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0') },
    __vrmAppris: appris,
    // 17 déc. (5.677) : les scripts isolés de Vestiaire parlent par le canal privé de vc.js (`__vrmCanalVc`) — servi ici sur le même bus.
    __vrmCanalVc: Object.freeze({ ecouter: (f) => { ecoutes.push(f); }, envoyer: (m) => { poster(m); return true; }, pret: () => true }),
    chrome: { runtime: { id: 'x', lastError: null, onMessage: { addListener(f) { ecouteur = f; } }, sendMessage(m, cb) { (P.envoyes = P.envoyes || []).push(m); if (cb) cb(); } }, storage: store } };
  Object.defineProperty(ctx, 'location', { get: () => { const u = new URL(P.href); return { href: P.href, hostname: u.hostname, origin: u.origin, pathname: u.pathname }; } });
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  if (fs.existsSync(PAGE_SRC)) vm.runInContext(fs.readFileSync(PAGE_SRC, 'utf8'), ctx, { filename: 'vc-suppr-ui.js' });
  P.ctx = ctx;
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
  const el = {};
  if (o.appris !== false) el['vestiaire:vc-supprimer'] = { sig: SIG.supprimer, confirme: true, at: Date.now() };
  if (o.confirmationApprise) el['vestiaire:vc-supprimer-confirmer'] = { sig: SIG.confirmer, confirme: true, at: Date.now() };
  const store = { vrmVcOnglets: { 7: { compte: o.compteOnglet || MOI } }, vrmAppris: { v: 1, el } };
  if (o.appris !== false) store.vrmVcSupprAdresse = ADRESSE;
  const onglets = [{ id: 7, url: 'https://fr.vestiairecollective.com/my-account/items/', status: 'complete', windowId: 1, index: 0 }];
  const items = { [ART]: { id: ART, compte: MOI, titre: 'Baskets inventées', prix: 120 }, [ART2]: { id: ART2, compte: MOI, titre: 'Autres baskets inventées', prix: 90 } };
  const f = faireFond({ src: SRC, store, onglets, lignes: { vc_listings: { items } } });
  const P = fairePage(f.ctx.chrome.storage.local, onglets, o.page);
  f.P = P;
  f.ctx.chrome.tabs.sendMessage = (id, m) => P.envoyer(id, m);
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 5000 ? 8000 : Math.min(ms || 0, 2));
  f.supprimer = (args = {}) => f.ctx.supprimeVcDepuisApp(Object.assign({ id: ART, titre: 'Baskets inventées', numero: '12', confirme: true, sansRetour: true }, args));
  f.touches = () => P.clics.filter((k) => k === 'supprimer').length;
  return f;
}
async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }
const ouvert = (f) => (f.j.ongletsCrees || []).concat(f.j.navigations || []).map((x) => x.url);
const faits = (f) => (f.ctx.chrome.storage.local.__store || f.store || {}).vrmVcSupprFaits || {};

(async () => {
  await essai('S1', async () => {
    const f = monde({ appris: false });
    const r = await f.supprimer();
    dit(r && r.accepte === false && r.code === 'pas-appris' && f.touches() === 0 && !ouvert(f).length && /supprime UNE annonce toi-même/.test(String(r.raison)),
      'S1 jamais appris : rien n’est touché ni ouvert, même confirmé ; le geste à faire est dit', JSON.stringify(r));
    const r0 = await f.supprimer({ sansRetour: false });
    dit(r0 && r0.code === 'pas-appris' && !r0.confirmation, 'S1c pas appris : pas même la confirmation (le bouton est éteint, le geste est dit)', JSON.stringify(r0));
    const e = await f.ctx.etatSupprVc();
    dit(e && e.ok === true && e.appris === false, 'S1b l’état « appris » rendu au panneau et à l’app : non', JSON.stringify(e));
  });
  await essai('S2', async () => {
    const f = monde();
    const r = await f.supprimer({ sansRetour: false });
    dit(r && r.accepte === false && r.code === 'sans-retour' && r.confirmation && r.confirmation.irreversible === true && /N°12/.test(r.confirmation.lignes.join(' ')) && f.touches() === 0 && !ouvert(f).length,
      'S2 sans « sans retour » : le fond rend SA confirmation (N°, irréversible), rien n’est touché', JSON.stringify(r));
    const r2 = await f.supprimer({ confirme: false });
    dit(r2 && r2.accepte === false && r2.code === 'confirmation' && f.touches() === 0, 'S2b sans `confirme` : refusé, rien ne part', JSON.stringify(r2));
  });
  await essai('S3', async () => {
    const f = monde();
    const r = await f.supprimer();
    const urls = ouvert(f);
    dit(r && r.accepte === true && r.etape === 'fait' && r.vu === true && f.touches() === 1 && f.P.clics.join() === 'supprimer',
      'S3 confirmé : UN toucher sur « Supprimer », la suppression de CE produit VUE ⇒ « fait »', JSON.stringify({ r, clics: f.P.clics }));
    dit(urls.length === 1 && urls[0] === 'https://fr.vestiairecollective.com/items/' + ART + '/edit' && (f.j.ongletsOptions || [])[0] && f.j.ongletsOptions[0].active === false,
      'S3b la page de CETTE annonce (adresse apprise) s’ouvre dans un onglet de travail en arrière-plan', JSON.stringify({ urls, o: f.j.ongletsOptions }));
    dit(f.P.ordres && f.P.ordres[0] && f.P.ordres[0].compte === MOI && f.P.ordres[0].produit === ART, 'S3c l’ordre porte le compte de l’annonce et son produit', JSON.stringify(f.P.ordres));
  });
  await essai('S4', async () => {
    const f = monde();
    await f.supprimer();
    const r = await f.supprimer();
    dit(r && r.accepte === false && r.code === 'deja' && f.touches() === 1, 'S4 un second toucher sur la même annonce ne retouche rien', JSON.stringify(r));
  });
  await essai('S5', async () => {
    const f = monde({ confirmationApprise: true, page: { avecDialogue: true } });
    const r = await f.supprimer();
    dit(r && r.etape === 'fait' && f.P.clics.join() === 'supprimer,confirmer', 'S5 Vestiaire demande confirmation : la confirmation apprise est touchée, puis vue ⇒ « fait »', JSON.stringify({ r, c: f.P.clics }));
    const g = monde({ page: { avecDialogue: true } });
    const s = await g.supprimer();
    dit(s && s.etape !== 'fait' && g.P.clics.join() === 'supprimer', 'S5b une confirmation jamais apprise n’est pas devinée : jamais « fait »', JSON.stringify({ s, c: g.P.clics }));
  });
  await essai('S6', async () => {
    const f = monde({ page: { mode: 'pasvu' } });
    const r = await f.supprimer();
    dit(r && r.accepte === true && r.etape === 'incertain' && f.touches() === 1, 'S6 touché mais la suppression pas vue ⇒ « pas sûr », jamais « fait »', JSON.stringify(r));
    const r2 = await f.supprimer();
    dit(r2 && r2.etape !== 'fait' && r2.code === 'deja' && f.touches() === 1, 'S6b « pas sûr » n’est jamais retouché', JSON.stringify(r2));
  });
  await essai('S7', async () => {
    const f = monde({ page: { moi: AUTRE } });
    const r = await f.supprimer();
    dit(r && r.accepte === false && r.code === 'autre-compte' && f.touches() === 0, 'S7 la page ouverte est sur un AUTRE compte ⇒ rien n’est touché, dit', JSON.stringify(r));
    const g = monde({ compteOnglet: AUTRE });
    const s = await g.supprimer();
    dit(s && s.accepte === false && g.touches() === 0 && !ouvert(g).length, 'S7b l’onglet Vestiaire est sur un autre compte ⇒ rien n’est ouvert ni touché', JSON.stringify(s));
  });
  await essai('S8', async () => {
    const f = monde({ page: { captcha: true } });
    const r = await f.supprimer();
    dit(r && r.accepte === false && r.code === 'verification' && f.touches() === 0, 'S8 contrôle anti-robot visible ⇒ rien n’est touché', JSON.stringify(r));
    const p = await f.ctx.pauseVc();
    dit(!!p, 'S8b … et la pause Vestiaire est posée', JSON.stringify(p));
  });
  await essai('S9', async () => {
    const f = monde();
    const r = await f.supprimer({ id: '99999999' });
    dit(r && r.accepte === false && r.code === 'inconnue' && f.touches() === 0, 'S9 une annonce pas lue sur Vestiaire ⇒ rien', JSON.stringify(r));
  });
  await essai('S10', async () => {
    const f = monde();
    const [x, y] = await Promise.all([f.supprimer(), f.supprimer({ id: ART2 })]);
    dit([x, y].filter((z) => z && z.code === 'en-cours').length === 1 && f.touches() === 1, 'S10 deux touchers au même instant ⇒ une seule suppression (une écriture Vestiaire à la fois)', JSON.stringify([x, y]));
  });
  await essai('S11', async () => {
    const f = monde({ appris: false });
    const a = await f.ctx.noterSupprUiVc({ bouton: SIG.supprimer, adresse: null });
    const e = await f.ctx.etatSupprVc();
    dit(a === false && e.appris === false && /adresse ne porte pas/.test(e.raison), 'S11 une suppression faite d’une page sans le produit dans l’adresse n’apprend rien (dit)', JSON.stringify({ a, e }));
    const t = f.P.ctx.window.__vrmVcSupprUiTest;
    const m = t && t.modeleAdresse('https://fr.vestiairecollective.com/items/' + ART + '/edit', ART);
    dit(m && m.modele === '/items/{produit}/edit', 'S11b la page retient l’adresse avec le produit dans SON trou', JSON.stringify(m));
    dit(t && t.modeleAdresse('https://fr.vestiairecollective.com/u/123456/items/' + ART, ART) === null, 'S11c une adresse qui porte un autre identifiant n’est pas retenue');
    const b = await f.ctx.noterSupprUiVc({ bouton: SIG.supprimer, confirmation: SIG.confirmer, adresse: m });
    const e2 = await f.ctx.etatSupprVc();
    dit(b === true && e2.appris === true && e2.confirmation === true, 'S11d avec l’adresse : appris (bouton + confirmation)', JSON.stringify({ b, e2 }));
    const l = f.lignes.vc_supprime_ui;
    const d = l && (l.data || l);
    dit(d && d.appris === true && !/"sig"|"tag"|"texte"|items\//.test(JSON.stringify(d)), 'S11e en base : « appris » oui/non, jamais une signature ni une adresse', JSON.stringify(l));
  });
  await essai('S12', async () => {
    // (23 déc.) un BROUILLON Vinted porte `brouillon: true` (sa suppression, 5.78x) : admis tel quel, rien d'autre — « sans retour » reste interdit.
    const s = fs.readFileSync(BADGE_SRC, 'utf8');
    const dem = /function demanderSuppression6\(ids\) \{([\s\S]*?)\n  \}/.exec(s);
    dit(!!dem && /action: actionSupprimer6\(\)[^}]*confirme: true(?:, \.\.\.\(x\.statut === 'brouillon' && actionSupprimer6\(\) === 'supprimerVintedCarte' \? \{ brouillon: true \} : \{\}\))? \}/.test(dem[1]) && !/sansRetour/.test(dem[1]) && /code === 'sans-retour'/.test(dem[1]),
      'S12 le premier envoi du panneau ne porte PAS « sans retour » : le fond rend SA confirmation d’abord', dem && dem[1].slice(0, 400));
    dit(/pf === 'vestiaire' \? 'supprimerVcCarte'/.test(s), 'S12b sur vestiairecollective.com, « Supprimer » du panneau va à la suppression Vestiaire');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-vc-supprimer : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
