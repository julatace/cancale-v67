// ════════════════════════════════════════════════════════════════════════════
//  audit-ext-frais — 29 déc. (Julien : « j'ai encore les articles d'il y a 3 heures », « j'ai rien arrêté »)
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) et le vrai bloc <geste-delibere> de vrm-ui.js :
//   L1 · « Tout arrêter » posé : la relecture de fond de SES annonces part quand même (les GESTES s'arrêtent, pas les lectures) ;
//   L2 · l'arrêt, lui, reste posé (rien ne le lève seul) ;
//   L3 · le panneau ouvert sur un dressing pas relu depuis la cadence de fond ⇒ UNE relecture du compte de l'onglet ('forcer') ;
//   L4 · une relecture essayée il y a moins de 2 min ⇒ rien de plus (jamais en rafale) ;
//   G1 · « Tout arrêter » venu de la carte SANS la preuve du geste voulu ⇒ rien n'est arrêté ;
//   G2 · avec la preuve (SON appui) ⇒ arrêté ;
//   G3 · l'écran d'action sans la preuve ⇒ rien n'est arrêté ;
//   G4 · « Reprendre » sans preuve ⇒ levé (lever n'est jamais gardé) ;
//   D1 · le geste voulu : appui puis clic sur le bouton visible depuis 400 ms ⇒ oui ;
//   D2 · bouton apparu sous le doigt (< 400 ms avant l'appui) ⇒ non ; D3 · clic livré en retard (page gelée) ⇒ non ;
//   D4 · clic sans appui sur CE bouton (rendu entre-temps) ⇒ non ; D5 · Entrée sur un focus posé par VRM ⇒ non ;
//   D6 · Entrée après SON Tab ⇒ oui ; D7 · événement fabriqué (isTrusted faux) ⇒ non ;
//   F1 · l'écran d'action ne donne JAMAIS le focus à « Tout arrêter ».
//  `--src chemin` : une autre copie de background.js (preuve sur le code d'avant, §6.1). `--ui chemin` : une autre vrm-ui.js.
//  `--mutation relecture|delibere|focus` : la règle réaffaiblie ⇒ l'audit DOIT être rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
let src = cheminSource();
let uiSrc = path.resolve(arg('--ui') || path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'));
let actionSrc = path.resolve(arg('--action') || path.join(path.dirname(src), 'vrm-action.js'));
const ecrire = (nom, t) => { const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'frais-')), nom); fs.writeFileSync(p, t); return p; };
if (MUT === 'relecture') { const t = fs.readFileSync(src, 'utf8'); const m = t.replace("    if (await sansSessionPourEcrire()) { for (const s of ['vinted', 'vestiaire', 'leboncoin'])", "    try { if ((await toutArreteDepuis(null)) > 0) return { saute: 'arret' }; } catch (_) {}\n    if (await sansSessionPourEcrire()) { for (const s of ['vinted', 'vestiaire', 'leboncoin'])"); if (m === t) { console.error('mutation introuvable'); process.exit(2); } src = ecrire('background.js', m); }
if (MUT === 'delibere') { const t = fs.readFileSync(src, 'utf8'); const m = t.replace("if (msg.on === true && msg.delibere !== true)", "if (false)"); if (m === t) { console.error('mutation introuvable'); process.exit(2); } src = ecrire('background.js', m); }
if (MUT === 'frise') { const t = fs.readFileSync(src, 'utf8'); const m = t.replace("if (FRISES_MODIF.republier.includes(cle)) { try {", "if (false) { try {"); if (m === t) { console.error('mutation introuvable'); process.exit(2); } src = ecrire('background.js', m); }
if (MUT === 'focus') { const t = fs.readFileSync(actionSrc, 'utf8'); const m = t.replace("const b = racine.querySelector('[data-reduire], [data-pause-apres], [data-modif-fermer]');", "const b = racine.querySelector('[data-arreter]');"); if (m === t) { console.error('mutation introuvable'); process.exit(2); } actionSrc = ecrire('vrm-action.js', m); }

let ko = 0;
const dit = (ok, quoi, detail) => { console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || detail === undefined ? '' : '  — ' + detail)); if (!ok) ko++; };
const vmCle = (ctx) => { try { return require('vm').runInContext('ATELIER_CLE', ctx); } catch (_) { return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const SENDER = { tab: { id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete' }, frameId: 0, url: 'https://www.vinted.fr/member/111' };

(async () => {
  console.log('Lectures malgré « Tout arrêter »');
  {
    const f = faireFond({ src, store: { vrmToutArrete: { on: true, at: Date.now() - 3 * 3600e3 } } });
    const { ctx } = f;
    const appels = [];
    ctx.sansSessionPourEcrire = async () => false;
    ctx.relectureVintedTick = async (s) => { appels.push('vinted:' + s); return { faits: [] }; };
    ctx.relectureVcTick = async () => ({ saute: 'onglet' });
    ctx.relectureLbcTick = async () => ({ saute: 'onglet' });
    let r = null; try { r = await ctx.relectureFondTick('alarme'); } catch (e) { r = { erreur: e.message }; }
    dit(appels.length === 1, 'L1 · « Tout arrêter » posé : la relecture de SES annonces part', JSON.stringify(r));
    let ta = 0; try { ta = await ctx.toutArreteDepuis(null); } catch (_) {}
    dit(ta > 0, 'L2 · l’arrêt reste posé (rien ne le lève seul)', String(ta));
  }
  {
    const f = faireFond({ src });
    const { ctx } = f;
    const un = [];
    ctx.relectureVintedUn = async (d, t, s) => { un.push([d, t && t.id, s]); return { lu: true }; };
    let a = null; try { a = typeof ctx.relireDepuisPanneau === 'function' ? await ctx.relireDepuisPanneau(SENDER, '111') : 'absente'; } catch (e) { a = 'erreur ' + e.message; }
    await attendre(20);
    dit(a === true && un.length === 1 && un[0][0] === 'www.vinted.fr' && un[0][1] === 7 && un[0][2] === 'forcer', 'L3 · panneau ouvert sur un dressing ancien : une relecture du compte de l’onglet', JSON.stringify({ a, un }));
    try { await ctx.majRelectureFond((st) => { st.s['vinted:111'] = { essai: Date.now() - 30000 }; }); } catch (_) {}
    let b = null; try { b = typeof ctx.relireDepuisPanneau === 'function' ? await ctx.relireDepuisPanneau(SENDER, '111') : 'absente'; } catch (e) { b = 'erreur ' + e.message; }
    await attendre(20);
    dit(b === true && un.length === 1, 'L4 · relecture commencée il y a 30 s : elle est dite en cours, rien de plus ne part', JSON.stringify({ b, n: un.length }));
  }
  console.log('La frise de l’atelier suit les réponses de Vinted');
  {
    const f = faireFond({ src });
    const { ctx } = f;
    const ATELIER = { v: 1, uid: '111', ids: ['5551'], i: 0, etat: 'arretee', lanceLe: 1, espacement: { min: 1, max: 2 }, paires: { '5551': { etape: 'cours', at: Date.now(), reprise: true, preuves: { coffre: Date.now() - 60000 } } } };
    try { await ctx.chrome.storage.local.set({ [ctx.ATELIER_CLE || 'vrmAtelierRepub']: ATELIER }); } catch (_) {}
    let cle = null; try { cle = vmCle(ctx); } catch (_) {}
    if (cle) await ctx.chrome.storage.local.set({ [cle]: ATELIER });
    try { await ctx.preuveModif('5551', 'brouillon', { draftId: '7777' }); await ctx.preuveModif('5551', 'supprimee'); } catch (_) {}
    await attendre(50);
    let e = null; try { e = await ctx.atelierEtat(); } catch (_) {}
    const p = e && e.paires && e.paires['5551'];
    dit(!!(p && p.preuves && p.preuves.brouillon > 0 && p.preuves.supprimee > 0 && p.preuves.coffre > 0), 'A1 · sans écran d’action ouvert : brouillon et suppression acceptés ⇒ datés sur la paire', JSON.stringify(p));
    let b = null; try { b = await ctx.preuvesDuBilan('5551', p); } catch (_) {}
    dit(!!(b && b.preuves && b.preuves.brouillon > 0 && b.preuves.supprimee > 0), 'A2 · la fin de la paire garde les preuves déjà rangées', JSON.stringify(b));
  }
  console.log('Le N° suit la republication par identité, dès le brouillon');
  {
    const f = faireFond({ src });
    const { ctx } = f;
    const cle = vmCle(ctx);
    await ctx.chrome.storage.local.set({ [cle]: { v: 1, uid: '111', ids: ['5551'], i: 0, etat: 'cours', lanceLe: 1, paires: { '5551': { etape: 'cours', at: Date.now(), preuves: { coffre: Date.now() } } } } });
    try { await ctx.preuveModif('5551', 'brouillon', { draftId: '7777' }); } catch (_) {}
    await attendre(50);
    let m = null; try { m = typeof ctx.anciensDesRepubs === 'function' ? await ctx.anciensDesRepubs('111') : 'absente'; } catch (e) { m = 'erreur ' + e.message; }
    dit(m && m['7777'] === '5551', 'N1 · le brouillon 7777 né de la republication de 5551 est relié à elle (identité rangée à la réponse de Vinted)', JSON.stringify(m));
    let m2 = null; try { m2 = typeof ctx.anciensDesRepubs === 'function' ? await ctx.anciensDesRepubs('222') : 'absente'; } catch (_) {}
    dit(m2 && typeof m2 === 'object' && !Object.keys(m2).length, 'N2 · un autre compte : rien', JSON.stringify(m2));
  }
  console.log('Le menu des comptes répond aussitôt (liste gardée de SON compte VRM)');
  {
    const f = faireFond({ src });
    const { ctx } = f;
    const vm = require('vm');
    let lus = 0;
    try { vm.runInContext("vendeurCourant = async () => 'vendeur-1'; comptesPanneau = async () => { globalThis.__lus = (globalThis.__lus || 0) + 1; await new Promise((r) => setTimeout(r, 300)); return { ok: true, comptes: [{ site: 'vinted', id: '111', nom: 'neuf' }] }; };", ctx); } catch (_) {}
    await ctx.chrome.storage.local.set({ vrmComptesPanneau: { qui: 'vendeur-1', at: Date.now() - 5 * 60000, comptes: [{ site: 'vinted', id: '111', nom: 'garde' }, { site: 'vinted', id: '222', nom: 'second' }] } });
    let r = null, dt = 0;
    try { const t0 = Date.now(); r = typeof ctx.comptesPanneauVite === 'function' ? await ctx.comptesPanneauVite() : 'absente'; dt = Date.now() - t0; } catch (e) { r = 'erreur ' + e.message; }
    dit(r && r.ok && Array.isArray(r.comptes) && r.comptes.length === 2 && dt < 150, 'K1 · le menu des comptes répond avec la liste gardée sans attendre la relecture', JSON.stringify({ r, dt }));
    await attendre(400); try { lus = vm.runInContext('globalThis.__lus || 0', ctx); } catch (_) {}
    const g = (await ctx.chrome.storage.local.get(['vrmComptesPanneau'])).vrmComptesPanneau;
    dit(lus === 1 && g && g.comptes && g.comptes[0].nom === 'neuf', 'K2 · puis la liste est relue en arrière-plan (une fois) et gardée', JSON.stringify({ lus, g }));
    await ctx.chrome.storage.local.set({ vrmComptesPanneau: { qui: 'autre-vendeur', at: Date.now(), comptes: [{ site: 'vinted', id: '999', nom: 'pas-a-lui' }] } });
    let r3 = null; try { r3 = typeof ctx.comptesPanneauVite === 'function' ? await ctx.comptesPanneauVite() : 'absente'; } catch (_) {}
    dit(r3 && r3.ok && !(r3.comptes || []).some((c) => c.id === '999'), 'K3 · la liste d’un AUTRE compte VRM n’est jamais montrée', JSON.stringify(r3));
  }
  console.log('Le bilan garde l’« avant » lu au départ (l’ancienne annonce supprimée n’est plus dans le dressing)');
  {
    const f = faireFond({ src });
    let fm = null; try { fm = f.ctx.finModif('republier', { modif: { id: '5551', preuves: { coffre: 1, brouillon: 2, supprimee: 3, enligne: 4 }, avant: { prix: 78, depuis: 1700000000000, statut: 'en_vente' } } }, { id: '5551', titre: 'Veste' }, { accepte: true, etape: 'fait', nouvelId: '7777', nouveau: 78 }, null, null); } catch (e) { fm = 'erreur ' + e.message; }
    const l = fm && fm.bilan && fm.bilan[fm.bilan.length - 1];
    dit(l && l.avant && l.avant.prix === 78 && l.avant.depuis === 1700000000000 && l.avant.statut === 'en_vente', 'V1 · mise en ligne programmée finie : Avant = 78 €, sa date et son état lus au départ (plus « — »)', JSON.stringify(l && l.avant));
  }
  console.log('L’icône de l’extension ouvre le panneau dans l’onglet du site (jamais un onglet Vinted créé)');
  {
    const f = faireFond({ src });
    const recus = [];
    f.ctx.chrome.tabs.sendMessage = (id, m, cb) => { recus.push({ id, a: m && m.action }); if (typeof cb === 'function') cb({ ok: true }); };
    let r1 = null, r2 = null;
    try { r1 = typeof f.ctx.ouvrirPanneauIci === 'function' ? await f.ctx.ouvrirPanneauIci({ id: 7, windowId: 1, url: 'https://www.vinted.fr/items/123', status: 'complete' }) : 'absente'; } catch (e) { r1 = 'erreur ' + e.message; }
    try { r2 = typeof f.ctx.ouvrirPanneauIci === 'function' ? await f.ctx.ouvrirPanneauIci({ id: 8, windowId: 1, url: 'https://vrm.center/', status: 'complete' }) : 'absente'; } catch (e) { r2 = 'erreur ' + e.message; }
    dit(r1 === true && recus.length === 1 && recus[0].id === 7 && recus[0].a === 'ouvrirPanneauIci' && !(f.j.ongletsCrees || []).length, 'I1 · sur vinted.fr : le panneau s’ouvre dans CET onglet, aucun onglet créé', JSON.stringify({ r1, recus, crees: f.j.ongletsCrees }));
    dit(r2 === false && recus.length === 1, 'I2 · hors des sites du panneau : rien n’est demandé à la page (VRM s’ouvre comme avant)', JSON.stringify({ r2, recus }));
  }
  console.log('« Tout arrêter » : seulement SON geste voulu');
  {
    const f = faireFond({ src });
    const sender = { tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0, url: 'https://www.vinted.fr/' };
    const on = () => !!(f.store.vrmToutArrete && f.store.vrmToutArrete.on === true);
    await f.envoyer({ from: 'vrm-badge', action: 'toutArreter', on: true }, sender); await attendre(30);
    dit(!on(), 'G1 · carte, sans preuve du geste : rien n’est arrêté', JSON.stringify(f.store.vrmToutArrete));
    await f.envoyer({ from: 'vrm-badge', action: 'toutArreter', on: true, delibere: true }, sender); await attendre(30);
    dit(on(), 'G2 · carte, SON appui : arrêté', JSON.stringify(f.store.vrmToutArrete));
    await f.envoyer({ from: 'vrm-badge', action: 'toutArreter', on: false }, sender); await attendre(30);
    dit(!on(), 'G4 · « Reprendre » sans preuve : levé', JSON.stringify(f.store.vrmToutArrete));
    await f.envoyer({ from: 'vrm-action', action: 'arreter' }, sender); await attendre(60);
    dit(!on(), 'G3 · écran d’action, sans preuve : rien n’est arrêté', JSON.stringify(f.store.vrmToutArrete));
  }
  console.log('Le geste voulu (vrm-ui.js <geste-delibere>)');
  {
    const ui = fs.readFileSync(uiSrc, 'utf8');
    const m = /\/\/ ══ 29 déc\.[^\n]*<geste-delibere>[\s\S]*?\/\/ <\/geste-delibere>/.exec(ui);
    if (!m) dit(false, 'D0 · le bloc <geste-delibere> existe dans vrm-ui.js');
    else {
      // 31 déc. au soir (Julien : « souvent, quand tu cliques, ça ne marche pas ») : l'appui est jugé à SON heure, pas à celle de sa livraison ;
      //   un bouton redessiné garde son âge ; redessiné entre l'appui et le relâcher, le geste passe au nouveau. Le reste ne change pas.
      let maint = 1000; const ecoutes = { window: {} }, minut = [];
      const win = { addEventListener: (t, fn) => { ecoutes.window[t] = fn; } };
      const ctx = vm.createContext({ window: win, performance: { now: () => maint }, Date, WeakMap, Number, Math, setTimeout: (fn) => { minut.push(fn); }, chrome: { runtime: {}, storage: { local: { set() {} } } } });
      vm.runInContext(m[0] + '\nthis.armer = armerDelibere; this.geste = gesteDelibere;', ctx);
      const bouton = () => { const l = {}; return { l, isConnected: true, getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 44 }), addEventListener: (t, fn) => { l[t] = fn; } }; };
      const ev = (el, o = {}) => ({ isTrusted: true, timeStamp: maint, detail: 1, clientX: 50, clientY: 20, composedPath: () => (el ? [el] : []), ...o });
      const bas = (el, o) => ecoutes.window.pointerdown(ev(el, o)), haut = (el, o) => ecoutes.window.pointerup(ev(el, o));
      const seul = () => { maint += 60000; };   // le bouton d'avant est loin : aucun âge hérité
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; bas(b); maint += 80; dit(ctx.geste(b, ev(b)) === true, 'D1 · appui puis clic sur le bouton visible : oui'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 100; bas(b); maint += 80; dit(ctx.geste(b, ev(b)) === false, 'D2 · bouton apparu sous le doigt 100 ms avant : non'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; const t0 = maint; maint += 3000; bas(b, { timeStamp: t0 }); dit(ctx.geste(b, ev(b, { timeStamp: t0 + 60 })) === true, 'D3 · SON clic livré 3 s plus tard (page occupée), bouton visible quand il a appuyé : oui'); }
      { seul(); const t0 = maint; maint += 2000; const b = bouton(); ctx.armer(b); maint += 900; bas(b, { timeStamp: t0 }); dit(ctx.geste(b, ev(b, { timeStamp: t0 + 60 })) === false, 'D3b · clic d’AVANT que le bouton n’existe, livré dessus par une page gelée : non'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; dit(ctx.geste(b, ev(b)) === false, 'D4 · clic sans appui sur CE bouton : non'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; b.l.focus(); dit(ctx.geste(b, ev(b, { detail: 0 })) === false, 'D5 · Entrée sur un focus posé par VRM : non'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; ecoutes.window.keydown({ isTrusted: true, key: 'Tab' }); maint += 50; b.l.focus(); maint += 300; dit(ctx.geste(b, ev(b, { detail: 0 })) === true, 'D6 · Entrée après SON Tab : oui'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; bas(b); maint += 80; dit(ctx.geste(b, ev(b, { isTrusted: false })) === false, 'D7 · événement fabriqué : non'); }
      { seul(); const b = bouton(); ctx.armer(b); maint += 900; minut.splice(0).forEach((f) => f()); b.isConnected = false; const b2 = bouton(); ctx.armer(b2); maint += 40; bas(b2); maint += 60; dit(ctx.geste(b2, ev(b2)) === true, 'D8 · bouton redessiné 40 ms avant l’appui (le panneau l’est à chaque pouls) : oui'); }
      { seul(); let agi = 0; const b = bouton(); ctx.armer(b, () => { agi++; }); maint += 900; minut.splice(0).forEach((f) => f()); bas(b); b.isConnected = false; const b2 = bouton(); ctx.armer(b2, () => { agi++; }); maint += 60; haut(b2); dit(agi === 1, 'D9 · redessiné ENTRE l’appui et le relâcher (aucun clic du navigateur) : l’arrêt part, une fois', agi);
        haut(b2); dit(agi === 1, 'D9b · un relâcher sans appui ne fait rien', agi); }
      { seul(); let agi = 0; const b = bouton(); ctx.armer(b, () => { agi++; }); maint += 100; bas(b); b.isConnected = false; const b2 = bouton(); ctx.armer(b2, () => { agi++; }); haut(b2); dit(agi === 0, 'D9c · redessiné, mais apparu 100 ms avant l’appui : non', agi); }
    }
  }
  console.log('« Republication terminée » seulement quand rien ne reste (série réelle)');
  {
    const ui = fs.readFileSync(uiSrc, 'utf8');
    const m = /  function resteSerie\(at\) \{[\s\S]*?\n  \}\n/.exec(ui);
    let r = null;
    if (m) { const c = vm.createContext({}); vm.runInContext(m[0] + '\nthis.f = resteSerie;', c);
      r = c.f({ ids: ['1', '2', '3', '4', '5', '6'], etat: 'cours', paires: { 1: { etape: 'fait' }, 2: { etape: 'fait' }, 3: { etape: 'fait' }, 4: { etape: 'planifiee' }, 5: { etape: 'arret' } } }); }
    dit(!!(r && r.n === 6 && r.faites === 3 && r.reste === 2 && r.echecs === 1), 'S1 · 6 lancées, 3 faites, 1 programmée, 1 attend, 1 arrêtée : 3 faites, 2 à venir, 1 arrêtée', JSON.stringify(r));
    const sans = (f) => fs.readFileSync(f, 'utf8').replace(/\/\/[^\n]*/g, '');
    const b = sans(path.join(path.dirname(uiSrc), 'vrm-badge.js')), ac = sans(actionSrc);
    dit(/U\.resteSerie\(listes && listes\.atelier\)/.test(b) && /rs && \(rs\.reste > 0 \|\| rs\.echecs > 0\) \? TU\('m3_serie_reste'/.test(b), 'S2 · le panneau ne dit « terminée » que si la série n’a plus rien');
    dit(/U\.resteSerie\(atelier7\)/.test(ac) && /rs && \(rs\.reste > 0 \|\| rs\.echecs > 0\) \? T\('m3_serie_reste'/.test(ac), 'S3 · l’écran plein aussi');
  }
  console.log('« Fermer » sur le bilan ferme vraiment');
  {
    const sans = (f) => fs.readFileSync(f, 'utf8').replace(/\/\/[^\n]*/g, '');
    const ac = sans(actionSrc), b = sans(path.join(path.dirname(uiSrc), 'vrm-badge.js'));
    const mA = /const cleBilan = \(a\) => [^;]+;/.exec(ac), mB = /const cleBilan6 = \(a\) => [^;]+;/.exec(b);
    const essai = (code, nom) => { if (!code) return null; const c = vm.createContext({ lotDe: (a) => (a ? `${a.sorte || ''}:${a.uid || ''}:${a.debut || ''}` : '') }); vm.runInContext(code + `\nthis.f = ${nom};`, c); return c.f; };
    const fA = essai(mA && mA[0], 'cleBilan'), fB = essai(mB && mB[0], 'cleBilan6');
    const sansDebut = { sorte: 'republier', uid: '111', debut: 1798560000000, modif: { id: '5551' } };
    dit(!!(fA && fA(sansDebut) && fA(sansDebut) === fA(JSON.parse(JSON.stringify(sansDebut)))) && /cleBilan\(a\) === fermeDebut/.test(ac), 'B1 · écran plein : un bilan sans début d’annonce se ferme quand même (sa clé n’est jamais vide)');
    dit(!!(fB && fB(sansDebut)) && /modifFermeDebut === cleBilan6\(a\)/.test(b), 'B2 · panneau : pareil (avant, NaN ≠ NaN : jamais fermé)');
  }
  {
    const a = fs.readFileSync(actionSrc, 'utf8').replace(/\/\/[^\n]*/g, '');
    const focusArret = /querySelector\(\s*'\[data-arreter\]'\s*\)\s*;?\s*if\s*\(\s*b\b[^)]*\)\s*b\.focus/.test(a) || /\[data-pause-apres\], \[data-fav-reprendre\], \[data-arreter\]'/.test(a) || /const b = racine\.querySelector\('\[data-arreter\]'\);/.test(a);
    dit(!focusArret, 'F1 · l’écran d’action ne donne jamais le focus à « Tout arrêter »');
  }
  console.log(ko ? `\n❌ ${ko} contrôle(s) en échec` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
