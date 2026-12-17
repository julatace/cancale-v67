// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE ROBOT DIT CE QUE FAIT VRM, DE LA MÊME SOURCE QUE LE FAIT (16 déc., ext. 5.670 `robotjournal`)
//         node scripts/audit-robot-journal.cjs [--prouve] [--src <background.js>]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (16 déc.) : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
// Cet audit EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), sans navigateur (le rendu : scripts/bancs/robot-journal.cjs) :
//   J1  Vinted répond 429 (`poserPauseVinted`) ⇒ UN fait `pause` dont l'heure EST celle de la pause posée ; la même pause
//       reposée ne fait pas un second fait (×2, même id) ;
//   J2  « Maintenant » (`robotEtat`) ⇒ « En pause jusqu'à HH:MM · trop de requêtes · rien à faire, ça reprend seul » (l'heure de
//       la pause) ; à dire une fois ;
//   J3  une action de la file refusée PENDANT la pause (la porte dit `plafond`) ⇒ fait `action` {refusee, N°, pause} — la raison
//       vient de la même source que la pause (revue #2128), jamais « limite de l'heure » ; jamais à dire ;
//   J4  santé illisible ⇒ « Ce que je fais : pas su » et « Actions cette heure : pas su » (jamais « tout va bien », jamais 0) ;
//   J5  journal illisible ⇒ journal `null` (« Journal : pas su »), aucun fait inventé ;
//   J6  la présence (`robotPourPresence`) se relit par la règle de l'app (`rjPresenceLue`) SANS rien perdre : la phrase du
//       compte en pause (clé à chiffres « m_pause_429 ») et ses chiffres ;
//   J7  « Tout arrêter » ⇒ fait `arret` à dire, et « Tout est arrêté (ton choix) » + suite « Touche « Reprendre » … ».
//   (17 déc., robot-accompagne — Julien : « que le robot parle plus […] que tout soit beaucoup plus accompagné »)
//   J8  chaque phrase de « Maintenant » a SA suite (`rjGeste`) ; phrase et suite ≤ 8 mots en français, aucun mot vague ; les
//       5 langues portent chaque clé ; la suite vient de la MÊME phrase (pause ⇒ « rien à faire », arrêt ⇒ « Reprendre ») ;
//   J9  abonnement fini, lu dans la DERNIÈRE réponse de la base gardée par la porte (`vrmAboCoupe`, ce compte VRM) ⇒ « Abonnement
//       VRM fini » + « Reprends-le … » ; réponse d'un AUTRE compte VRM ou périmée ⇒ rien n'est dit (jamais deviné) ;
//   J10 l'Accueil (`accueilEtat`) commence par le robot (phrase + suite, dans la langue demandée) et porte `premiers` ; « × »
//       (`premiersVus`) les range pour de bon ;
//   J11 les premiers pas (vrm-accueil.js, `etapesPremiers`) ne se cochent que sur ce qui a été LU : rien lu ⇒ rien coché,
//       « pas su » ⇒ jamais coché ; tout fait ⇒ le bloc disparaît.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : null; };
let BG = arg('src') || process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'pause-muette': ["sansRejet(noterRobot('pause',", "if (false) sansRejet(noterRobot('pause',"],
  // (indépendant du nom que l'empaqueteur donne aux variables : « s », « s2 »…)
  'tout-va-bien': ['if (!fi || x.relie == null || x.ta == null || x.site === "vinted" && (', 'if (!fi || false && ('],
  // Le refus pendant la pause redevient « limite de l'heure » (revue #2128).
  'refus-pause-oublie': ["e.site === 'vinted' && pauseIci === true", 'false'],
  'parle-tout': ['var rjParle = (e) => !!e && RJ_PARLE.includes(e.k);', 'var rjParle = (e) => !!e;'],
  // La règle de l'APP (src/robotJournal.js, celle qui relit la présence) : une clé à chiffres (« m_pause_429 ») refusée.
  'geste-muet': ['const g = RJ_GESTES.find(([re]) => re.test(c));', 'const g = null;'],
  'abo-devine': ["return Date.now() - Number(lu.at || 0) < ABO_COUPE_GARDE_MS ? lu.v : null;", 'return true;'],
  'abo-autre-compte': ['lu.owner !== String(s.user_id) ||', ''],
  'actions-muettes': ["aDireActions: ici === null ? [] : ici.filter((e) => e.k === 'action' &&", "aDireActions: ici === null ? [] : ici.filter((e) => false &&"],
  'premiers-sans-preuve': ["const lu = d && Number(d.total) > 0 ? true :", 'const lu = true ? true :', 'accueil'],
  'cle-sans-chiffre': ["/^[a-z][a-z0-9_]{1,40}$/.test(String(p.cle || ''))", "/^[a-z_]{2,40}$/.test(String(p.cle || ''))", 'src'],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m, ...(arg('src') ? ['--src', arg('src')] : [])], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ J\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const mut = arg('mutation');
let ACCUEIL = path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-accueil.js');
if (mut && MUTATIONS[mut] && MUTATIONS[mut][2] === 'accueil') {
  const M = MUTATIONS[mut]; const s0 = fs.readFileSync(ACCUEIL, 'utf8');
  if (!s0.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `accueil-${mut}-${process.pid}.js`); fs.writeFileSync(dest, s0.split(M[0]).join(M[1])); ACCUEIL = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let REGLE = path.join(__dirname, '..', 'src', 'robotJournal.js');
if (mut && MUTATIONS[mut] && MUTATIONS[mut][2] === 'src') {
  const M = MUTATIONS[mut]; const s = fs.readFileSync(REGLE, 'utf8');
  if (!s.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `regle-robot-journal-${mut}-${process.pid}.mjs`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); REGLE = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
} else if (mut && MUTATIONS[mut] && MUTATIONS[mut][2] === 'accueil') {
  // (déjà posée plus haut)
} else if (mut) {
  const M = MUTATIONS[mut]; const s = fs.readFileSync(BG, 'utf8');
  if (!M || !s.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-robot-journal-${mut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const UID = '4242';
// L'heure dite : « HH:MM » le même jour, « jeu. 00:10 » si la pause finit le lendemain (jamais rouge à minuit).
const { heureAttendue: hm } = require('./_heure-attendue.cjs');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
function monter() {
  const T0 = Date.now();
  const f = faireFond({ src: BG, lignes: { main: {} }, store: { vrmChoixComptes: { [UID]: { choix: 'oui', login: 'banc_sophie', at: T0 } }, vrmCaptureComplete: { [UID]: T0 - 25 * 60000 } } });
  // L'onglet : un compte Vinted, relié (le lien et le compte de l'onglet sont jugés ailleurs : audit-robot-relie).
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  return f;
}
const journal = async (f) => { for (let i = 0; i < 30; i++) { const j = await f.ctx.lireJournalRobot(); if (Array.isArray(j) && j.length) return j; await attendre(20); } return f.ctx.lireJournalRobot(); };

(async () => {
  if (typeof monter().ctx.robotEtat !== 'function') { dit(false, 'J0 `robotEtat` existe dans l’extension (capacité robotjournal)'); console.log(`\n❌ robot-journal : ${ko} rouge(s)`); process.exit(1); }
  console.log('J1–J3 · une pause, une action refusée');
  { const f = monter();
    await f.ctx.poserPauseVinted(429, 'api');
    const p = (await f.ctx.chrome.storage.local.get('vrmPauseVinted')).vrmPauseVinted || {};
    const j = await journal(f);
    const e = (j || []).filter((x) => x.k === 'pause');
    dit(e.length === 1 && e[0].v.st === 429 && Number(e[0].v.h) === Number(p.jusqua), 'J1 429 ⇒ UN fait « pause », son heure = celle de la pause posée', { e, jusqua: p.jusqua });
    await f.ctx.poserPauseVinted(429, 'api');
    await attendre(80);
    const j2 = (await f.ctx.lireJournalRobot()).filter((x) => x.k === 'pause');
    dit(j2.length === 1 && j2[0].id === (e[0] || {}).id, 'J1 la même pause reposée ⇒ même fait (même id : jamais redit)', j2);
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    const pp = await f.ctx.pauseVinted();
    dit(r && r.maintenant && r.maintenant.texte === `En pause jusqu’à ${hm(pp.jusqua)} · trop de requêtes` && r.geste && r.geste.texte === 'Rien à faire : ça reprend seul', 'J2 « Maintenant » ⇒ « En pause jusqu’à HH:MM · trop de requêtes » + suite « Rien à faire : ça reprend seul »', r && { m: r.maintenant, g: r.geste });
    dit(r && r.aDire.length === 1 && r.aDire[0].texte === `Vinted : trop de requêtes · pause jusqu’à ${hm(Number(e[0] && e[0].v.h))} · rien à faire, ça reprend seul`, 'J2 la pause est à dire, une fois', r && r.aDire);
    await f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: UID, num: 'B12' }, async () => ({ ok: false, code: 'plafond', error: 'limite' }));
    const j3 = await f.ctx.lireJournalRobot();
    const a = j3.find((x) => x.k === 'action');
    dit(!!a && a.v.s === 'republier' && a.v.i === 'refusee' && a.v.n === 'B12' && a.v.r === 'pause', 'J3 action refusée pendant la pause ⇒ fait « action » {republier, refusee, B12, pause}', a);
    const r3 = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(!!r3 && !r3.aDire.some((x) => x.k === 'action') && r3.journal.some((x) => x.texte === 'Refusé : Republier · N° B12 · pause Vinted'), 'J3 jamais à dire, mais dans « Ce qu’il a fait » (« pause Vinted »)', r3 && { aDire: r3.aDire, journal: r3.journal.map((x) => x.texte) });
    // J6 la présence relue par la règle de l'app.
    const pres = await f.ctx.robotPourPresence([{ site: 'vinted', id: UID, nom: 'banc_sophie' }]);
    const { rjPresenceLue } = await import(REGLE);
    const lu = rjPresenceLue(JSON.parse(JSON.stringify(pres)), Date.now());
    const c = lu && lu.comptes[0];
    dit(!!c && c.m.cle === 'm_pause_429' && c.d.some((d) => d.cle === 'd_pause_429') && lu.j.length >= 2, 'J6 la présence se relit dans l’app sans rien perdre (m_pause_429, d_pause_429, faits)', { pres: pres && pres.comptes, lu }); }
  console.log('J4–J5 · pas su');
  { const f = monter(); f.ctx.santeComptes = async () => null;
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.cle === 'm_passu' && r.maintenant.texte === 'Ce que je fais : pas su', 'J4 santé illisible ⇒ « Ce que je fais : pas su »', r && r.maintenant);
    dit(r && r.details.some((d) => d.texte === 'Actions cette heure : pas su') && !r.details.some((d) => /0\/50/.test(d.texte)), 'J4 « Actions cette heure : pas su » (jamais 0/50)', r && r.details); }
  { const f = monter(); const g0 = f.ctx.chrome.storage.local.get;
    f.ctx.chrome.storage.local.get = (k, cb) => { if ([].concat(k).includes('vrmRobotJournal') && typeof cb !== 'function') return Promise.reject(new Error('stockage')); return g0(k, cb); };
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.journal === null && r.aDire.length === 0, 'J5 journal illisible ⇒ null (« Journal : pas su »), rien à dire', r && { journal: r.journal, aDire: r.aDire }); }
  console.log('J7 · Tout arrêter');
  { const f = monter();
    await f.ctx.poserToutArrete(true);
    await journal(f);
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.texte === 'Tout est arrêté (ton choix)' && r.geste && r.geste.texte === 'Touche « Reprendre » dans le panneau VRM' && r.aDire.some((x) => x.k === 'arret' && x.texte === 'Tout arrêté (ton choix)'), 'J7 « Tout arrêté (ton choix) » dit ; suite « Touche « Reprendre » dans le panneau VRM »', r && { m: r.maintenant, g: r.geste, aDire: r.aDire }); }
  console.log('J8 · chaque phrase a sa suite, courte, dans les 5 langues');
  { const R = await import(REGLE);
    const L = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) L[l] = (await import(path.join(__dirname, '..', 'src', 'i18n', 'langues', l, 'robotJournal.js'))).default;
    const mots = (t) => (String(t).replace(/(\d\d):(\d\d)/g, '$1h$2').replace(/[→·:«»“”„()]/g, ' ').match(/[\p{L}\p{N}{}’'.\-]+/gu) || []).length;
    const ms = Object.keys(L.fr).filter((k) => /^rj\.m_/.test(k)).map((k) => k.slice(3));
    const sans = ms.filter((k) => { const g = R.rjGeste({ cle: k }); return !g || !L.fr['rj.' + g.cle]; });
    dit(ms.length >= 30 && !sans.length, `J8 chaque phrase de « Maintenant » (${ms.length}) a sa suite`, sans);
    // Les variables remplies comme à l'écran, avec la sorte la PLUS longue (« Message à un favori ») : « {s} » n'est pas un mot.
    const sMax = Object.keys(L.fr).filter((k) => /^rj\.s\./.test(k)).map((k) => L.fr[k]).sort((x, y) => mots(y) - mots(x))[0];
    const rempli = (t) => String(t).split('{s}').join(sMax).split('{h}').join('14:05').split('{n}').join('B12');
    const longs = Object.keys(L.fr).filter((k) => /^rj\.[mg]_/.test(k) && mots(rempli(L.fr[k])) > 8).map((k) => k + ' : ' + rempli(L.fr[k]) + ' (' + mots(rempli(L.fr[k])) + ')');
    dit(!longs.length, `J8 phrase et suite ≤ 8 mots (français, variables remplies, sorte la plus longue : « ${sMax} »)`, longs);
    const vagues = Object.keys(L.fr).filter((k) => /^rj\.[mg]_/.test(k) && /\b(bientôt|quelques|peut-être|un moment|parfois|plus tard)\b/i.test(L.fr[k]));
    dit(!vagues.length, 'J8 aucun mot vague (bientôt, quelques, peut-être, un moment…)', vagues);
    const manque = []; for (const l of ['en', 'es', 'it', 'de']) for (const k of Object.keys(L.fr)) if (/^rj\.(g_|m_abonnement|ui\.ensuite)/.test(k) && !L[l][k]) manque.push(l + ':' + k);
    dit(!manque.length, 'J8 les 5 langues portent chaque suite', manque);
    const g = (c) => (R.rjGeste({ cle: c }) || {}).cle;
    dit(g('m_pause_429') === 'g_seul' && g('m_plafond_jour') === 'g_demain' && g('m_arrete') === 'g_reprendre' && g('m_verification') === 'g_verifier' && g('m_repos') === 'g_repos' && g('m_inconnue') === undefined, 'J8 la suite vient de la MÊME phrase (pause ⇒ seul, limite du jour ⇒ demain, arrêt ⇒ Reprendre ; inconnue ⇒ rien)', ['m_pause_429', 'm_plafond_jour', 'm_arrete', 'm_verification', 'm_repos', 'm_inconnue'].map(g)); }
  console.log('J9 · abonnement fini, lu dans la dernière réponse de la base');
  { const f = monter();
    const moi = String((await f.ctx.loadSession()).user_id);   // la session du banc (celle que le fond garde en mémoire)
    await f.ctx.chrome.storage.local.set({ vrmAboCoupe: { owner: moi, v: true, at: Date.now() - 60000 } });
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.cle === 'm_abonnement' && r.maintenant.texte === 'Abonnement VRM fini : je n’agis plus' && r.geste && r.geste.texte === 'Reprends-le : VRM → Paramètres → Abonnement', 'J9 réponse de la base « fini » pour CE compte ⇒ « Abonnement VRM fini : je n’agis plus » + « Reprends-le … »', r && { m: r.maintenant, g: r.geste }); }
  { const f = monter();
    await f.ctx.chrome.storage.local.set({ vrmAboCoupe: { owner: 'u-autre-compte-vrm', v: true, at: Date.now() - 60000 } });
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.cle !== 'm_abonnement', 'J9 réponse d’un AUTRE compte VRM ⇒ rien n’est dit de l’abonnement', r && r.maintenant); }
  { const f = monter();
    const moi = String((await f.ctx.loadSession()).user_id);
    await f.ctx.chrome.storage.local.set({ vrmAboCoupe: { owner: moi, v: true, at: Date.now() - 2 * 3600000 } });
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.cle !== 'm_abonnement', 'J9 réponse périmée (2 h) ⇒ rien n’est dit (jamais deviné)', r && r.maintenant); }
  console.log('J10 · l’Accueil commence par le robot ; les premiers pas se rangent');
  { const f = monter();
    f.ctx.etatConnexion = async () => ({ etat: 'connecte', email: 'banc@vrm.test', vinted: { uid: UID, login: 'banc_sophie' } });
    await f.ctx.poserToutArrete(true); await journal(f);
    const a = await f.ctx.accueilEtat('en');
    dit(a && a.robot && a.robot.cle === 'm_arrete' && a.robot.texte === 'Everything is stopped (your choice)' && a.robot.geste && a.robot.geste.texte === 'Tap “Resume” in the VRM panel', 'J10 l’Accueil (anglais) ⇒ le robot : « Everything is stopped (your choice) » + « Tap “Resume” … »', a && a.robot);
    dit(a && a.premiers && a.premiers.vu === false, 'J10 premiers pas pas encore rangés ⇒ premiers.vu = false', a && a.premiers);
    await f.ctx.premiersPasVus();
    const a2 = await f.ctx.accueilEtat('fr');
    dit(a2 && a2.premiers && a2.premiers.vu === true && a2.robot && a2.robot.texte === 'Tout est arrêté (ton choix)', 'J10 « × » ⇒ premiers.vu = true (pour de bon) ; le robot en français', a2 && { p: a2.premiers, r: a2.robot }); }
  console.log('J11 · premiers pas cochés sur ce qui est LU');
  { const vm = require('vm'); const ctx = { window: {}, globalThis: null, navigator: { language: 'fr-FR' }, matchMedia: () => ({ matches: false }), performance: { now: () => 0 }, requestAnimationFrame: () => 0 };
    ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(ACCUEIL, 'utf8'), ctx);
    const A = ctx.VRM_ACCUEIL;
    const etats = (e) => A.etapesPremiers(e).map((x) => x.fait);
    const rien = { lien: { etat: 'deconnecte' }, sites: [{ site: 'vinted', onglets: 0, compte: null }, { site: 'leboncoin', onglets: 0, compte: null }], depuis: { total: 0, n: {} }, reste: null, premiers: { vu: false } };
    dit(JSON.stringify(etats(rien)) === JSON.stringify([false, false, false, false]), 'J11 rien lu ⇒ rien coché', etats(rien));
    const passu = { lien: { etat: 'connecte' }, sites: [{ site: 'vinted', onglets: 1, compte: { id: UID } }], depuis: null, reste: null, premiers: { vu: false } };
    dit(etats(passu)[0] === true && etats(passu)[1] === true && etats(passu)[2] === null, 'J11 « Depuis » pas lu ⇒ étape 3 « pas su », jamais cochée', etats(passu));
    const h = A.html(passu, passu, null);
    dit(/data-ac-premiers="2"/.test(h) && /data-ac-pp="3" data-etat="passu"/.test(h) && h.indexOf('data-ac-robot=') < h.indexOf('data-ac-premiers') && h.indexOf('data-ac-premiers') < h.indexOf('data-ac-lien='), 'J11 dessin : robot, puis premiers pas (2 sur 3), puis le lien ; étape 3 « pas su »', h.slice(0, 600));
    const fait = { lien: { etat: 'connecte' }, sites: [{ site: 'vinted', onglets: 1, compte: { id: UID } }], depuis: { total: 3, n: { ventes: 3 } }, reste: [], premiers: { vu: false } };
    dit(!/data-ac-premiers/.test(A.html(fait, fait, null)), 'J11 tout fait (lien, site, une écriture acceptée) ⇒ le bloc disparaît');
    dit(!/data-ac-premiers/.test(A.html(Object.assign({}, passu, { premiers: { vu: true } }), null, null)) && !/data-ac-premiers/.test(A.html(Object.assign({}, passu, { premiers: null }), null, null)), 'J11 rangé par « × » ou illisible ⇒ rien');
    const sansRobot = A.html(Object.assign({}, fait, { robot: null }), null, null);
    dit(/data-ac-robot="passu"/.test(sansRobot) && /Ce que je fais : pas su/.test(sansRobot) && !/tout va bien/.test(sansRobot), 'J11 robot pas lu ⇒ « Ce que je fais : pas su » (jamais « tout va bien »)'); }
  console.log('J12 · « Me dire chaque action » : la liste vient du fond, la page décide (éteint par défaut)');
  { const f = monter();
    await f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: UID, num: 'B7' }, async () => ({ ok: false, code: 'plafond', error: 'limite' }));
    await journal(f);
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && Array.isArray(r.aDireActions) && r.aDireActions.length === 1 && /^Refusé : Republier · N° B7/.test(r.aDireActions[0].texte) && !r.aDire.some((x) => x.k === 'action'), 'J12 action finie ⇒ dans aDireActions (pour l’interrupteur), jamais dans aDire', r && { a: r.aDireActions, d: r.aDire });
    const cap = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-capte.js'), 'utf8');
    dit(/let ditSuite = true, ditActions = false;/.test(cap) && /ditActions && Array\.isArray\(e\.aDireActions\)/.test(cap) && /vrmRobotActions === true/.test(cap), 'J12 la page ne dit les actions que si « Me dire chaque action » est allumé (éteint par défaut)');
    const badge = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
    dit(/data-robot-sw="\$\{k\}"|data-robot-sw=/.test(badge) && /class="sw7 sw7-b"[^`]*data-robot-sw/.test(badge) && /role="switch"[^`]*data-robot-sw|data-robot-sw[^`]*role="switch"/.test(badge), 'J12 deux interrupteurs iOS (sw7, role=switch) dans le panneau');
  }
  console.log(ko ? `\n❌ robot-journal : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ robot-journal : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ J? ' + (e && e.stack || e)); process.exit(1); });
