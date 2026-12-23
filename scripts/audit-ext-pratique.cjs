#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  L'EXTENSION PRATIQUE (23 déc., ext. 5.775.0) — Julien : « tout doit être fait parfait », l'abonnement Extension à 10 €.
//  Le VRAI `background.js` dans un `vm` (`_fond-vm.cjs`), données inventées (le dépôt est public).
//    C  deux copies de VRM (zip + boutique) : UNE agit — la boutique, sinon la plus récente, sinon le plus petit id ;
//       la copie en retrait ne prend aucun geste (gardeStricte, compteur, commandes de l'app), finit une mise en ligne
//       engagée, lit encore ; une copie vue il y a plus de 15 min ne compte plus.
//    P  « Prête ✓ » : chaque point ok · geste · passu, des codes.
//    R  réglages de l'extension dans le compte : la date la plus récente gagne clé par clé ; une lecture ratée n'écrit rien ;
//       un réglage local plus récent n'est jamais écrasé.
//    O  un autre outil : annonces disparues et réapparues sous un autre id (même signature) hors journal de VRM ⇒ signe, une
//       fois ; celles que VRM a republiées ne comptent pas.
//    H  ce qu'il reste pour l'heure : la règle du compteur (essai), rien de pris.
//    D  le diagnostic : aucun identifiant de compte, l'aperçu rangé est CE qui part ; sans aperçu, rien ne part.
//    N  navigateur et bloqueurs : un onglet chargé sans script de contenu, des lectures qui n'arrivent plus ⇒ la cause et le
//       geste (Brave : le bouclier) ; les capacités mesurées décident, jamais le nom seul.
//    K  le captcha : l'arrêt reste, la phrase dit COMMENT le faire.
//  Usage : node scripts/audit-ext-pratique.cjs [--src bg.js] [--prouve]   (--prouve : chaque mutation doit rougir)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const ID_A = 'a'.repeat(32), ID_B = 'b'.repeat(32), ID_MOI_ZIP = 'c'.repeat(32);
const ev = (f, x) => vm.runInContext(x, f.ctx);

async function controles(src) {
  const res = [];
  const dit = (ok, nom) => { res.push({ ok: !!ok, nom }); };
  const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, `${nom} — exception : ${String(e && e.message || e).slice(0, 120)}`); } };
  const fond = (o = {}) => { const f = faireFond(Object.assign({ src }, o)); f.ctx.chrome.runtime.id = o.monId || ID_MOI_ZIP; f.ctx.chrome.runtime.getManifest = () => ({ version: '5.775.0', ...(o.boutique ? { update_url: 'https://clients2.google.com/service/update2/crx' } : {}) }); return f; };

  // ── C. LA COPIE SEULE ─────────────────────────────────────────────────────────────────────────────────────────────
  await essai('C', async () => {
    const f = fond();
    const g = (a, b) => ev(f, 'copieGagne')(a, b);
    dit(g({ id: ID_B, origine: 'boutique', version: '5.700.0' }, { id: ID_A, origine: 'main', version: '5.775.0' }) === true, 'C1 la copie de la boutique agit, même plus ancienne');
    dit(g({ id: ID_B, origine: 'main', version: '5.775.0' }, { id: ID_A, origine: 'main', version: '5.774.0' }) === true, 'C2 deux zips : la plus récente agit');
    dit(g({ id: ID_A, origine: 'main', version: '5.775.0' }, { id: ID_B, origine: 'main', version: '5.775.0' }) === true && g({ id: ID_B, origine: 'main', version: '5.775.0' }, { id: ID_A, origine: 'main', version: '5.775.0' }) === false, 'C3 même version : le plus petit identifiant, la MÊME décision des deux côtés');
    // Moi = zip ; une copie boutique vue il y a 1 min ⇒ en retrait.
    const t = Date.now();
    const f2 = fond({ store: { vrmCopiesVues: { [ID_A]: { origine: 'boutique', version: '5.775.0', at: t - 60000 } } } });
    const rt = await f2.ctx.copieEnRetrait();
    dit(rt && rt.origine === 'boutique', 'C4 une copie de la boutique vue sur la page ⇒ celle-ci (zip) se met en retrait');
    const gs = await f2.ctx.gardeStricte('111', { domain: 'www.vinted.fr' }, { reserve: 5, secu: { sorte: 'autre', mode: 'clic' } });
    dit(gs && gs.ok === false && gs.code === 'retrait' && gs.rienParti === true, 'C5 en retrait : un geste est refusé (« retrait », rien n’est parti)');
    const gl = await f2.ctx.gardeStricte('111', { domain: 'www.vinted.fr' }, { lecture: true });
    dit(!(gl && gl.code === 'retrait'), 'C6 en retrait : une LECTURE passe la porte de la copie');
    const c1 = await f2.ctx.compterAction('111', 50, 1, false);
    dit(c1 && c1.ok === false && c1.code === 'retrait', 'C7 en retrait : le compteur d’actions ne donne aucune place');
    const c2 = await f2.ctx.compterAction('111', 50, 1, false, { engage: true });
    dit(c2 && c2.ok === true, 'C8 en retrait : une mise en ligne DÉJÀ engagée (ancienne supprimée) se finit');
    f2.ctx.relaisSessionOwner = async () => 'owner-banc';
    f2.lignes.cmd_dist_1 = { etat: 'attente', geste: 'offre' };
    const dt = await f2.ctx.distanceTickUn('test');
    dit(dt && dt.saute === 'retrait' && f2.lignes.cmd_dist_1.etat === 'attente', 'C9 en retrait : aucune commande de l’app n’est prise (l’autre copie la prend)');
    const f3 = fond({ store: { vrmCopiesVues: { [ID_A]: { origine: 'boutique', version: '5.775.0', at: t - 16 * 60000 } } } });
    dit((await f3.ctx.copieEnRetrait()) === null, 'C10 une copie vue il y a plus de 15 min ne compte plus (désinstallée)');
    const f4 = fond({ boutique: true, monId: ID_B, store: { vrmCopiesVues: { [ID_A]: { origine: 'main', version: '5.775.0', at: t - 60000 } } } });
    dit((await f4.ctx.copieEnRetrait()) === null, 'C11 la copie de la boutique, à côté d’un zip, agit');
    // L'annonce reçue de content.js : seulement de CETTE extension, depuis un onglet vinted.fr.
    const f5 = fond();
    const r5 = await f5.envoyer({ from: 'vrm-copie', action: 'vue', id: ID_A, origine: 'boutique', version: '5.775.0' }, { id: 'zzzz', tab: { id: 7, url: 'https://www.vinted.fr/' } });
    const r6 = await f5.envoyer({ from: 'vrm-copie', action: 'vue', id: ID_A, origine: 'boutique', version: '5.775.0' }, { id: ID_MOI_ZIP, tab: { id: 7, url: 'https://www.vinted.fr/' } });
    dit(r5 && r5.ok === false && r6 && r6.ok === true && f5.store.vrmCopiesVues && f5.store.vrmCopiesVues[ID_A], 'C12 l’annonce d’une copie n’est notée que si elle vient de NOTRE script, sur vinted.fr');
  });

  // ── P. « PRÊTE ✓ » ─────────────────────────────────────────────────────────────────────────────────────────────────
  await essai('P', async () => {
    const f = fond({ onglets: [] });
    const p = await f.ctx.preteEtat();
    const k = (x) => (p.points.find((q) => q.k === x) || {}).e;
    dit(p && Array.isArray(p.points) && ['vrm', 'onglet', 'compte', 'version', 'navigateur', 'seule'].every((x) => p.points.some((q) => q.k === x)), 'P1 six points : VRM, onglet, compte, version, navigateur, copie seule');
    dit(k('onglet') === 'geste' && k('compte') === 'passu' && p.pret === false, 'P2 aucun onglet vinted.fr ⇒ « ouvre vinted.fr », le compte « — », pas prête');
    const t = Date.now();
    const f2 = fond({ store: { vrmCopiesVues: { [ID_A]: { origine: 'boutique', version: '5.775.0', at: t } } } });
    const p2 = await f2.ctx.preteEtat();
    const s2 = p2.points.find((q) => q.k === 'seule');
    dit(s2 && s2.e === 'geste' && s2.v && s2.v.origine === 'boutique', 'P3 deux VRM ⇒ le point « une seule extension » dit laquelle agit');
  });

  // ── R. LES RÉGLAGES DANS LE COMPTE ──────────────────────────────────────────────────────────────────────────────────
  await essai('R', async () => {
    // R1 : un réglage local jamais rangé (version d'avant) part dans la ligne dédiée.
    const f = fond({ store: { vrm_repub_choix: { k: 'delai', d: 20 } } });
    const r = await f.ctx.synchroReglagesExt('test');
    const l = f.lignes.vrm_reglages_ext;
    dit(r && r.ok && l && l.cles && l.cles.vrm_repub_choix && l.cles.vrm_repub_choix.v.d === 20 && !f.lignes.main, 'R1 un réglage local rangé dans `vrm_reglages_ext` (jamais `main`)');
    // R2 : nouvelle installation (rien en local) ⇒ le compte est relu, le réglage revient.
    const f2 = fond({ lignes: { vrm_reglages_ext: { v: 1, cles: { vrmRobot: { v: 'essentiel', at: 5000 }, vrm_repub_choix: { v: { k: 'delai', d: 30 }, at: 6000 } } } } });
    await f2.ctx.synchroReglagesExt('test');
    dit(f2.store.vrmRobot === 'essentiel' && f2.store.vrm_repub_choix && f2.store.vrm_repub_choix.d === 30, 'R2 une nouvelle installation retrouve ses réglages');
    // R3 : un réglage local PLUS RÉCENT n'est jamais écrasé ; il repart vers le compte.
    const f3 = fond({ store: { vrmRobot: 'non', vrmReglagesExtMeta: { vrmRobot: { at: 9000, h: '"non"' } } }, lignes: { vrm_reglages_ext: { v: 1, cles: { vrmRobot: { v: 'tout', at: 8000 } } } } });
    await f3.ctx.synchroReglagesExt('test');
    dit(f3.store.vrmRobot === 'non' && f3.lignes.vrm_reglages_ext.cles.vrmRobot.v === 'non', 'R3 un réglage local plus récent n’est jamais écrasé (il part)');
    // R4 : lecture ratée ⇒ rien n'est écrit, rien n'est adopté.
    const f4 = fond({ store: { vrmRobot: 'non', vrmReglagesExtMeta: { vrmRobot: { at: 9000, h: '"non"' } } }, lectureKO: (u) => /vrm_reglages_ext/.test(u) });
    const r4 = await f4.ctx.synchroReglagesExt('test');
    dit(r4 && r4.ok === false && f4.lignes.vrm_reglages_ext === undefined, 'R4 une lecture ratée n’écrit RIEN');
    // R5 : la cadence, les messages, les automatismes : déjà dans `vrm_reglages_auto` — une installation neuve la lit.
    const f5 = fond({ lignes: { main: { vinted_cadence: { comptes: { 111: { actionsHeure: 30, at: 1 } } } } } });
    const cad = await f5.ctx.cadenceCompte('111');
    dit(cad && cad.actionsHeure === 30, 'R5 la cadence vient du compte VRM (une installation neuve la retrouve)');
  });

  // ── O. UN AUTRE OUTIL ──────────────────────────────────────────────────────────────────────────────────────────────
  await essai('O', async () => {
    const it = (id, titre, prix) => ({ id, title: titre, price: { amount: prix }, brand_title: 'Nike', size_title: '42' });
    const avant = [it(1001, 'Air Max 90 blanche', '80.0'), it(1002, 'Dunk low panda', '95.0'), it(1003, 'Jordan 1 mid', '120.0')];
    const apres = [it(2001, 'Air Max 90 blanche', '80.0'), it(2002, 'Dunk low panda', '95.0'), it(1003, 'Jordan 1 mid', '120.0')];
    const f = fond();
    await f.ctx.observerAutreOutil('111', avant);
    const n = await f.ctx.observerAutreOutil('111', apres);
    dit(n === 2 && f.store.vrmAutreOutil && f.store.vrmAutreOutil['111'] && f.store.vrmAutreOutil['111'].n === 2, 'O1 deux annonces republiées sans VRM ⇒ un signe noté');
    const s = await f.ctx.autreOutilAMontrer();
    await f.ctx.autreOutilVu('111');
    const s2 = await f.ctx.autreOutilAMontrer();
    dit(s && s.n === 2 && s2 === null, 'O2 dit UNE fois (« J’ai compris » le range)');
    // Le lendemain, encore deux républications par l'autre outil : rien n'est redit avant 30 jours.
    await f.ctx.observerAutreOutil('111', [it(3001, 'Air Max 90 blanche', '80.0'), it(3002, 'Dunk low panda', '95.0'), it(1003, 'Jordan 1 mid', '120.0')]);
    dit((await f.ctx.autreOutilAMontrer()) === null, 'O2b pas redit avant 30 jours, même si l’autre outil continue');
    const f2 = fond({ store: { vrmRepubJournal: { '111_1001': { nouvelId: '2001' }, '111_1002': { nouvelId: '2002' } } } });
    await f2.ctx.observerAutreOutil('111', avant);
    const n2 = await f2.ctx.observerAutreOutil('111', apres);
    dit(n2 === 0 && !(f2.store.vrmAutreOutil && f2.store.vrmAutreOutil['111']), 'O3 les annonces que VRM a republiées ne comptent pas');
    const f3 = fond();
    await f3.ctx.observerAutreOutil('111', avant);
    const n3 = await f3.ctx.observerAutreOutil('111', [it(2001, 'Air Max 90 blanche', '80.0'), it(1002, 'Dunk low panda', '95.0'), it(1003, 'Jordan 1 mid', '120.0')]);
    dit(n3 === 1 && !(f3.store.vrmAutreOutil && f3.store.vrmAutreOutil['111']), 'O4 une seule annonce (il a pu le faire à la main) ⇒ rien dit');
    dit(f.j.vinted.length === 0 && f2.j.vinted.length === 0, 'O5 aucune requête vers Vinted');
  });

  // ── H. CE QU'IL RESTE POUR L'HEURE ──────────────────────────────────────────────────────────────────────────────────
  await essai('H', async () => {
    const t = Date.now();
    const f = fond({ store: { vrmActions: { 111: [t - 60000, t - 120000, t - 180000] } } });
    const h = await f.ctx.resteHeure('111');
    dit(h && Number.isInteger(h.max) && h.reste === h.max - 3 && h.reserve === 5, `H1 « encore N actions » = le plafond de la règle du compteur moins les gestes de l'heure (${h && h.reste}/${h && h.max})`);
    dit((f.store.vrmActions['111'] || []).length === 3, 'H2 rien n’est pris en le demandant (essai)');
    const pleines = Array.from({ length: 60 }, (_, i) => t - 1000 * (i + 1));
    const f2 = fond({ store: { vrmActions: { 111: pleines }, vrmRepubAttente: { j1: { id: 'j1', uid: '111', du: t + 5 * 60000 } } } });
    const h2 = await f2.ctx.resteHeure('111');
    dit(h2 && h2.reste === 0 && h2.file === 1 && h2.prochaine >= t + 5 * 60000 - 1000, 'H3 l’heure pleine : 0, 1 en file, prochaine à l’heure prévue (ou quand une place se libère)');
    const f3 = fond({ store: { vrmActions: 'cassé' } });
    f3.ctx.chrome.storage.local.get = async () => { throw new Error('stockage'); };
    const h3 = await f3.ctx.resteHeure('111');
    dit(h3 && h3.reste === null, 'H4 stockage muet ⇒ « — » (jamais un nombre inventé)');
    // H5 : la carte du panneau sur vinted.fr reçoit ces nombres (`etatSite` ⇒ `site.heure`), pour la phrase à la place de la jauge.
    const f5 = fond({ store: { vrmActions: { 111: [t - 60000, t - 120000] } } });
    const es = await f5.ctx.etatSite('https://www.vinted.fr/', 7);
    dit(es && es.site && es.site.heure && es.site.heure.reste === es.site.heure.max - 2, `H5 la carte du panneau reçoit ce qu’il reste pour l’heure (${es && es.site && JSON.stringify(es.site.heure && { r: es.site.heure.reste, m: es.site.heure.max })})`);
  });

  // ── D. LE DIAGNOSTIC ─────────────────────────────────────────────────────────────────────────────────────────────────
  await essai('D', async () => {
    const f = fond({ vrm: (e) => (e.mode === 'rapport-extension' ? { status: 200, body: { ok: true } } : null), store: { vrmDiagRecents: [{ k: 'lecture_ko', at: Date.now() }, { k: 'lecture_ko', at: Date.now() }, { k: 'reseau', at: Date.now() }] } });
    const r0 = await f.ctx.diagEnvoyer();
    dit(r0 && r0.ok === false && r0.code === 'apercu' && !f.j.vrmApi.some((e) => e.mode === 'rapport-extension'), 'D1 sans aperçu vu, rien ne part');
    const a = await f.ctx.diagApercu();
    const txt = JSON.stringify(a.corps);
    dit(a.ok && a.corps.diagnostic === true && a.corps.pannesParType && a.corps.pannesParType.lecture_ko === 2 && Array.isArray(a.corps.cadence), 'D2 l’aperçu : pannes par type, cadence, système');
    dit(!/compte_banc|banc@vrm\.test|owner-banc|"111"/.test(txt), 'D3 aucun identifiant de compte, aucun e-mail, aucun pseudo dans l’aperçu');
    const r1 = await f.ctx.diagEnvoyer();
    const envoi = f.j.vrmApi.filter((e) => e.mode === 'rapport-extension').pop();
    dit(r1 && r1.ok && envoi && JSON.stringify(envoi.corps) === txt, 'D4 ce qui part est EXACTEMENT l’aperçu montré');
  });

  // ── N. NAVIGATEUR ET BLOQUEURS ──────────────────────────────────────────────────────────────────────────────────────
  await essai('N', async () => {
    const f = fond();
    const eb = ev(f, 'effetsBloqueur');
    const t = Date.now();
    const ong = [{ id: 7, status: 'complete' }];
    dit(eb(ong, {}, null, t, t - 60000) === 'contenu', 'N1 onglet chargé, script de contenu jamais vu ⇒ « contenu » (bloqueur ou onglet à recharger)');
    dit(eb(ong, {}, null, t, t - 5000) === null, 'N2 le fond vient de démarrer ⇒ on attend (jamais un faux bloqueur)');
    dit(eb(ong, { 7: t - 11 * 60000 }, { okAt: t - 20 * 60000 }, t, t - 3600000) === 'capte', 'N3 le script tourne mais plus aucune lecture n’arrive ⇒ « capte » (requêtes bloquées)');
    dit(eb(ong, { 7: t - 11 * 60000 }, { okAt: t - 60000 }, t, t - 3600000) === null, 'N4 les lectures arrivent ⇒ rien de bloqué');
    // Intégration : Brave (marque), mais seulement parce que l'EFFET est mesuré.
    const f2 = fond();
    ev(f2, 'VIE_DU_FOND = Date.now() - 60000');
    f2.ctx.navigator = { userAgent: 'Mozilla/5.0 Chrome/131.0.0.0', brave: { isBrave: () => Promise.resolve(true) }, userAgentData: { brands: [{ brand: 'Brave', version: '131' }, { brand: 'Chromium', version: '131' }], platform: 'Windows' } };
    const n2 = await f2.ctx.navigateurCompat();
    dit(n2 && n2.bloque === 'contenu' && n2.conseil === 'brave' && (n2.items.find((x) => x.k === 'contenu') || {}).e === 'non', 'N5 Brave + script de contenu absent ⇒ « baisse le bouclier pour vinted.fr »');
    const f3 = fond({ store: { vrmContenuVu: { 7: Date.now() - 1000 } } });
    f3.ctx.navigator = f2.ctx.navigator;
    const n3 = await f3.ctx.navigateurCompat();
    dit(n3 && n3.conseil === null && n3.nom === 'Brave', 'N6 Brave qui marche (effets mesurés normaux) ⇒ aucun conseil : le nom seul ne décide rien');
    const f4 = fond();
    ev(f4, 'VIE_DU_FOND = Date.now() - 60000');
    f4.ctx.navigator = { userAgent: 'Mozilla/5.0 Chrome/131.0.0.0', userAgentData: { brands: [{ brand: 'Google Chrome', version: '131' }, { brand: 'Chromium', version: '131' }], platform: 'macOS' } };
    const n4 = await f4.ctx.navigateurCompat();
    dit(n4 && n4.conseil === 'recharger', 'N7 Chrome + script absent ⇒ « recharge l’onglet ; sinon un bloqueur de pub »');
  });

  // ── K. LE CAPTCHA DIT COMMENT ───────────────────────────────────────────────────────────────────────────────────────
  await essai('K', async () => {
    const f = fond();
    const p = String(ev(f, 'PHRASE_CAPTCHA'));
    dit(/ouvre vinted\.fr/.test(p) && /ouvre une annonce/.test(p) && /réponds à la vérification/.test(p), 'K1 la phrase du captcha dit comment : ouvrir vinted.fr, une annonce, répondre');
  });
  // ── S. LE SERVEUR : la route existante range le diagnostic sans rien de personnel ; la ligne des réglages passe par la route
  //    des gestes (offres Gratuit et Extension, que la base refuse en écriture directe) ─────────────────────────────────────────
  await essai('S', async () => {
    const racine = path.join(__dirname, '..');
    const { normaliserRapportExt } = await import(path.join(racine, 'api/_lib/rapport-extension.js'));
    const n = normaliserRapportExt({ version: '5.775.0', diagnostic: true, os: 'macOS', majeure: 131, cadence: [{ actionsHeure: 50, uid: '123456', pseudo: 'jean' }],
      pannesParType: { lecture_ko: 3, 'jean.dupont@mail.fr': 1 }, files: { miseEnLigne: 2 }, copie: 'seule' });
    const t = JSON.stringify(n);
    dit(n && n.diagnostic === true && n.os === 'macOS' && n.pannesParType && n.pannesParType.lecture_ko === 3 && !/123456|jean|mail\.fr/.test(t), 'S1 le serveur garde le diagnostic, jette tout identifiant (compte, pseudo, e-mail)');
    const { FAMILLES_GESTE } = await import(path.join(racine, 'api/_lib/lignes-geste.js'));
    dit(FAMILLES_GESTE.some((f) => f.re.test('vrm_reglages_ext')) && !FAMILLES_GESTE.some((f) => f.re.test('main')), 'S2 `vrm_reglages_ext` passe par la route des gestes ; `main` jamais');
    const bg = fs.readFileSync(src, 'utf8');
    const m = /const LIGNES_GESTE_RE = (\/.+\/);/.exec(bg);
    const re = m ? eval(m[1]) : null;
    dit(re && re.test('vrm_reglages_ext') && !re.test('main'), 'S3 l’extension envoie `vrm_reglages_ext` par cette route quand la base refuse');
  });
  // ── U. LES PHRASES : la fenêtre de l'icône et l'app disent les nombres du fond, « — » quand ils manquent ──────────────────
  await essai('U', async () => {
    const racine = path.join(__dirname, '..');
    const pop = vm.createContext({ navigator: { language: 'fr-FR' }, console });
    vm.runInContext(fs.readFileSync(path.join(racine, 'vinted-sync-extension/pratique-popup.js'), 'utf8'), pop);
    const P = pop.VRM_PRATIQUE;
    const t = new Date(2026, 11, 23, 14, 5).getTime();
    const a = P.phraseHeure({ reste: 12, file: 3, prochaine: t });
    dit(/Encore 12 actions/.test(a) && /3 en file/.test(a) && /14:05|14 h 05|14h05/.test(a), `U1 fenêtre : « ${a} »`);
    const b = P.phraseHeure({ reste: null, file: null });
    dit(/Encore — actions/.test(b) && /— en file/.test(b) && !/\d/.test(b), `U2 pas su ⇒ « — » (« ${b} »)`);
    const { heureLue, phraseHeure } = await import(path.join(racine, 'src/robot/resteHeure.js'));
    const fr = (await import(path.join(racine, 'src/i18n/langues/fr/extPratique.js'))).default;
    const tr = (k, v = {}) => String(fr[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v[x] != null ? v[x] : ''));
    const lu = heureLue({ 123: { r: 7, m: 50, z: 5, f: 2, p: t }, 'pseudo': { r: 1 } }, t - 1000);
    dit(lu && lu.length === 1 && lu[0].reste === 7 && lu[0].file === 2, 'U3 app : la présence relue (compte numérique seulement)');
    const c = phraseHeure(lu[0], tr, () => '14:05');
    dit(c === 'Encore 7 actions cette heure · 2 en file, prochaine vers 14:05', `U4 app : « ${c} »`);
    const d = phraseHeure(heureLue({ 123: { r: -3, f: 'x' } }, t)[0], tr, () => '');
    dit(/Encore — actions/.test(d) && /— en file/.test(d), `U5 app : un nombre faux ⇒ « — » (« ${d} »)`);
    for (const l of ['en', 'es', 'it', 'de']) {
      const m = (await import(path.join(racine, `src/i18n/langues/${l}/extPratique.js`))).default;
      dit(Object.keys(fr).every((k) => typeof m[k] === 'string' && m[k] && (fr[k].match(/\{\w+\}/g) || []).join() === (m[k].match(/\{\w+\}/g) || []).join()), `U6 ${l} : chaque texte traduit, mêmes variables`);
    }
  });
  return res;
}

// ── LES MUTATIONS : chacune doit faire rougir au moins un contrôle ─────────────────────────────────────────────────
const MUTATIONS = {
  'rang-inverse': ['if (rang(a) !== rang(b)) return rang(a) > rang(b);', 'if (rang(a) !== rang(b)) return rang(a) < rang(b);'],
  'porte-geste-retiree': ['if (!opts.lecture) { const rt = await copieEnRetrait().catch(() => null); if (rt) return refusRetrait(rt); }', ''],
  'compteur-sans-retrait': ["if (rt) return { ok: false, code: 'retrait', n: 0, resteMs: COPIE_VUE_MS, retrait: rt }; }", '}'],
  'engage-ignore': ['if (!(opts && opts.engage === true)) { const rt', 'if (true) { const rt'],
  'distance-prend': ["if (await copieEnRetrait().catch(() => null)) { await publierPresence(moi, false).catch(() => {}); return { lu: false, saute: 'retrait' }; }", ''],
  'copie-sans-delai': ['t - Number(c.at) < COPIE_VUE_MS)', 't - Number(c.at) < 1e15)'],
  'reglage-lecture-ratee-ecrit': ["if (!Array.isArray(rows)) { noterDiag('reglages_ext_lecture_ratee'); return { ok: false, code: 'lecture' };   }", 'if (!Array.isArray(rows)) rows.length;'],
  'reglage-serveur-ecrase': ['if (okS && atS > atL) adopter[k]', 'if (okS) adopter[k]'],
  'outil-journal-ignore': ['const vrm = journalIds instanceof Set ? journalIds : new Set();', 'const vrm = new Set();'],
  'outil-seuil-un': ['AUTRE_OUTIL_MIN = 2', 'AUTRE_OUTIL_MIN = 1'],
  'outil-redit': ['if (!deja) {', 'if (true) {'],
  'reste-sans-max': ["if (essai) return { ok: true, n: tous.length, max: maxP, essai: true };", "if (essai) return { ok: true, n: tous.length, essai: true };"],
  'diag-sans-apercu': ["if (!a || !a.corps || !(Date.now() - Number(a.at) < DIAG_APERCU_MS)) return { ok: false, code: 'apercu', raison: 'Regarde d’abord l’aperçu.' };", "if (!a) a = { at: Date.now(), corps: await construireDiagnostic() };"],
  'diag-autre-corps': ['body: JSON.stringify(a.corps), signal: signalDelai(12000) });\n    if (r && r.ok) { try { await chrome.storage.local.remove(DIAG_APERCU)', 'body: JSON.stringify(Object.assign({}, a.corps, { at: Date.now() + 1 })), signal: signalDelai(12000) });\n    if (r && r.ok) { try { await chrome.storage.local.remove(DIAG_APERCU)'],
  'bloqueur-sans-attente': ['if (t - Number(vieDuFond || t) > CONTENU_ATTENTE_MS && ', 'if ('],
  'bloqueur-nom-seul': [["else if (bloque) conseil = m.nom === 'Brave' ? 'brave'", "else if (bloque || m.nom === 'Brave') conseil = m.nom === 'Brave' ? 'brave'"], ['  if (manque.length) {\n    if (!CAP.alarms', "  if (manque.length || m.nom === 'Brave') {\n    if (!CAP.alarms"]],
  'copie-tout-expediteur': ["if (!sender || sender.id !== copieDeMoi().id || !sender.tab ||", 'if (!sender || !sender.tab ||'],
  'reglage-hors-route': ['|vrm_reglages_ext', ''],
  'carte-sans-heure': ['    site.heure = await resteHeure(String(site.id)).catch(() => null);\n', ''],
  'captcha-vague': ['ouvre vinted.fr dans cet onglet, ouvre une annonce, réponds à la vérification qui s’affiche.', 'fais-la sur vinted.fr.'],
};

async function main() {
  const argv = process.argv.slice(2);
  const src = cheminSource();
  const res = await controles(src);
  let rouge = 0;
  for (const r of res) { console.log(`${r.ok ? '✅' : '❌'} ${r.nom}`); if (!r.ok) rouge++; }
  if (argv.includes('--prouve')) {
    const code = fs.readFileSync(src, 'utf8');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-pratique-'));
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      const paires = Array.isArray(m[0]) ? m : [m];
      const absent = paires.find(([a]) => !code.includes(a));
      if (absent) { console.log(`❌ mutation « ${nom} » : texte introuvable (le contrôle ne juge plus ce code)`); rouge++; continue; }
      const f = path.join(tmp, `${nom}.js`);
      fs.writeFileSync(f, paires.reduce((c, [a, b]) => c.replace(a, b), code));
      const r = await controles(f);
      const casses = r.filter((x) => !x.ok).map((x) => x.nom.split(' ')[0]);
      console.log(`${casses.length ? '✅' : '❌'} mutation « ${nom} » ⇒ ${casses.length ? 'rougit : ' + casses.join(', ') : 'RESTE VERTE'}`);
      if (!casses.length) rouge++;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(rouge ? `\n❌ audit-ext-pratique : ${rouge} contrôle(s) rouge(s)` : '\n✅ audit-ext-pratique : copie seule, Prête ✓, réglages dans le compte, autre outil, reste de l’heure, diagnostic, bloqueurs, captcha — tenus.');
  process.exit(rouge ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
