#!/usr/bin/env node
// audit-v18-demarrage (28 déc.) — LES NEUF DÉFAUTS DU DÉMARRAGE (docs/passation/audit-2026-12-27/app-demarrage.json).
// Le VRAI code est exécuté : modules purs, route /api/push, et les fonctions prises telles quelles dans les écrans (`corps`).
//   D1 la session garde la date et les champs d'inscription · D2 se déconnecter quitte les notifications, un appareil = un compte
//   D3 paiement confirmé ⇒ publié · D4 « Désactiver » tient · D5 Premiers pas relit au retour · D6 suppression ratée ⇒ le compte reste
//   D7 appareil pas enregistré ⇒ dit, la question reste · D8 résilié ⇒ publié · D9 « Actualiser » répond toujours
// Données inventées, aucun réseau. `--prouve` : chaque correction défaite dans une copie ⇒ au moins un rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..'), lire = (p) => fs.readFileSync(path.join(R, p), 'utf8'), imp = (p) => import('file://' + path.join(R, p));
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300))); };
// Le texte d'une fonction, de son début à l'accolade qui la ferme (chaînes, gabarits et commentaires sautés).
function corps(src, debut) {
  const i0 = src.indexOf(debut); if (i0 < 0) throw new Error('introuvable : ' + debut);
  let i = src.indexOf('{', i0 + debut.length - 1), n = 0; const pile = [];
  for (; i < src.length; i++) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && d === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === '\'' || c === '"') { for (i++; src[i] !== c; i++) if (src[i] === '\\') i++; continue; }
    if (c === '`') { for (i++; src[i] !== '`'; i++) if (src[i] === '\\') i++; continue; }
    if (c === '{') n++; if (c === '}' && --n === 0) return src.slice(i0, i + 1);
  }
  throw new Error('pas fermée : ' + debut);
}
const vide = () => {}, faire = (code, env) => new Function('env', `with (env) { ${code} }`)(new Proxy(env, { has: (t, k) => k in t || !(k in globalThis), get: (t, k) => (k === Symbol.unscopables ? undefined : t[k]) }));
const memoire = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const tr = (k) => k, dors = (ms) => new Promise((r) => setTimeout(r, ms));
const bloc = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : ' + (e && e.message)); } };

(async () => {
  const APP = lire('src/App.jsx'), REG = lire('src/ecrans/Reglages.jsx'), MAIN = lire('src/main.jsx'), ACC = lire('src/accueilNouveaux/AccueilNouveaux.jsx');
  const U = { id: 'u1', email: 'a@banc.test', created_at: '2026-12-27T10:00:00Z', user_metadata: { prenom: 'Lou', pays: 'FR', parrain: 'ABC', groupe: 'g', secret: 'x' }, factors: [] };
  const attendu = { id: 'u1', email: 'a@banc.test', created_at: U.created_at, user_metadata: { prenom: 'Lou', pays: 'FR', parrain: 'ABC', groupe: 'g' } };
  const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  await bloc('D1', async () => {
    const { utilisateurDe } = await imp('src/utilisateurSession.js'), rec = await imp('public/recuperation.js');
    const deb = APP.indexOf('const sessionFrom = (j) => ({'), sf = APP.slice(deb, APP.indexOf('\n});', deb) + 4);
    const s = faire(sf + '; return sessionFrom;', { AUTH: {}, utilisateurDe, totpVerifies: () => [], totpNoms: () => ({}) })({ access_token: 'a', refresh_token: 'b', user: U });
    dit(egal(s.user, attendu), 'D1 la vraie réponse de connexion garde la date d’inscription et les champs utiles, rien d’autre', s.user);
    const me = await faire(corps(APP, 'const fetchMe = async (token) => {') + '; return fetchMe;', { utilisateurDe, SUPABASE_URL: '', SUPABASE_KEY: '', totpVerifies: () => [], totpNoms: () => ({}), fetch: async () => ({ ok: true, json: async () => U }) })('j');
    dit(me && me.created_at === U.created_at && me.user_metadata.prenom === 'Lou', 'D1 le lien de l’e-mail (fetchMe) aussi', me);
    dit(/writeSession\(\{ \.\.\.sess, user: utilisateurDe\(me\)/.test(APP), 'D1 la session du lien range ce compte entier');
    dit(egal(rec.utilisateur(U, ''), attendu) && /user:utilisateur\(c\.json\.user,email\)/.test(lire('public/recuperation.js')), 'D1 le nouveau mot de passe aussi, même liste que l’app');
    const ecrites = [], comp = (user, valide = true) => faire(corps(APP, 'const completerUtilisateur = async () => {') + '; return completerUtilisateur;', { AUTH: { session: { access_token: 'j', user }, user }, authValid: () => valide, RECOVERY_PENDING: false, utilisateurDe, fetchMe: async () => ({ ...attendu, _totp: [] }), writeSession: (x) => ecrites.push(x) })();
    await comp({ id: 'u1', email: 'a@banc.test' }); await comp(attendu); await comp({ id: 'autre' });
    dit(ecrites.length === 1 && egal(ecrites[0].user, attendu) && /_emitAuth\(\);\s*completerUtilisateur\(\);/.test(APP), 'D1 une session d’avant est complétée une fois ; jamais avec un autre compte', ecrites);
  });
  // ── un navigateur doublé
  const ls = memoire(); def('localStorage', ls);
  let abonne = null, desabos = 0; const reg = { pushManager: { getSubscription: async () => abonne, subscribe: async () => (abonne = faireSub()) } };
  const faireSub = () => ({ endpoint: 'https://push.banc/1', toJSON: () => ({ endpoint: 'https://push.banc/1', keys: {} }), unsubscribe: async () => { desabos++; abonne = null; } });
  def('Notification', { permission: 'granted', requestPermission: async () => 'granted' });
  def('navigator', { serviceWorker: { ready: Promise.resolve(reg), getRegistration: async () => reg } }); def('window', globalThis);
  const P = await imp('src/pushAppareil.js');
  await bloc('D2', async () => {
    const ordre = []; abonne = faireSub(); desabos = 0;
    const quitter = (opts, permission = 'granted') => { Notification.permission = permission; return faire(corps(APP, 'const authSignOut = (opts) => {') + '; return authSignOut;', { ...P, AUTH: { user: { id: 'u1', email: 'a' }, session: { access_token: 'jet' } }, SUPABASE_URL: '', SUPABASE_KEY: '', location: { replace: () => ordre.push('page') },
      fetch: async (u, i) => { ordre.push(u + ' ' + i.headers.Authorization + ' ' + i.body); await dors(30); return { ok: true, status: 200 }; }, fermerCetteSession: () => ordre.push('session'), viderNombresAnnonces: vide, deconnecterExtension: vide, deconnecterExtensionAncienne: vide, extSait: () => 'ok', __vmrPlusieurs: false, __vmrEtat: null, writeSession: vide, wipeLocalData: vide })(opts); };
    quitter(); await dors(450);
    dit(ordre.length === 3 && /^\/api\/push Bearer jet .*unsubscribe.*push\.banc\/1/.test(ordre[0]) && ordre[1] === 'session' && ordre[2] === 'page' && desabos === 1, 'D2 « Se déconnecter » : l’appareil quitte le compte, PUIS la session se ferme, puis la page', ordre);
    ordre.length = 0; quitter(undefined, 'default'); const tout = ordre.slice(); await dors(350);
    dit(tout[0] === 'session' && ordre.length === 2, 'D2 un appareil jamais abonné n’attend rien', ordre);
    ordre.length = 0; abonne = faireSub(); quitter({ sessionDejaFermee: true }); await dors(400);
    dit(abonne === null && !ordre.includes('session'), 'D2 session déjà fermée partout : l’appareil se désabonne quand même', ordre);
    abonne = faireSub(); const fin = await Promise.race([P.quitterPush({ fetch: () => new Promise(vide), jeton: 'j', ms: 100 }).then(() => 'rendu'), dors(1500).then(() => 'bloqué')]); dit(fin === 'rendu', 'D2 une panne ne retient jamais la déconnexion');
    // la route, sur une fausse base qui garde ses écritures
    process.env.SUPABASE_SERVICE_KEY = 'svc'; const e = (n) => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/' + n, keys: { p256dh: 'p', auth: 'a' } });
    const base = { u1: { subs: [e('tel'), e('pc')], rev: 'r1', prefs: { x: 1 } }, u2: { subs: [e('autre')], rev: 'r2' } }; let droits = [], concurrent = false;
    def('fetch', async (u, i = {}) => { const url = decodeURIComponent(String(u)); const o = (url.match(/owner=eq\.([^&]+)/) || [])[1], ne = (url.match(/owner=neq\.([^&]+)/) || [])[1], cs = (url.match(/data=cs\.([^&]*?)(?:&select|$)/) || [])[1];
      droits.push((i.headers || {}).apikey); const rep = (j) => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
      if (i.method === 'PATCH') { const rev = (url.match(/rev=eq\.([^&]+)/) || [])[1]; if (concurrent && o === 'u1') { concurrent = false; base.u1 = { ...base.u1, rev: 'r-autre' }; } if (!o || !base[o] || base[o].rev !== rev) return rep([]); base[o] = JSON.parse(i.body).data; return rep([{ owner: o }]); }
      return rep(Object.entries(base).filter(([k, v]) => (o ? k === o : ne ? k !== ne : true) && (!cs || v.subs.some((s) => s.endpoint === JSON.parse(cs).subs[0].endpoint))).map(([owner, data]) => ({ owner, data }))); });
    const push = await imp('api/_lib/push.js'), owner = await imp('api/_lib/owner.js');
    const ctx = Object.values(owner).concat(Object.values(push)).find((x) => x && typeof x.run === 'function');
    await ctx.run({ owner: 'u2' }, async () => push.retirerAppareilAilleurs(e('tel').endpoint));
    dit(base.u1.subs.length === 1 && base.u1.subs[0].endpoint.endsWith('pc') && base.u1.prefs.x === 1 && base.u2.subs.length === 1, 'D2 l’appareil passé chez un autre vendeur quitte le premier (les autres appareils et préférences restent)', base);
    // (29 déc., revue api) une écriture concurrente de SA liste (le PATCH gardé ne touche rien, mais répond 2xx) : relu, rejoué.
    base.u1 = { subs: [e('tel'), e('pc')], rev: 'r1', prefs: { x: 1 } }; concurrent = true;
    await ctx.run({ owner: 'u2' }, async () => push.retirerAppareilAilleurs(e('tel').endpoint));
    dit(base.u1.subs.length === 1 && base.u1.subs[0].endpoint.endsWith('pc') && concurrent === false, 'D2 un retrait qui ne touche aucune ligne (liste réécrite entre-temps) est relu et rejoué, jamais compté fait', base.u1);
    const route = lire('api/push.js');
    const abo = corps(route, "if (body.action === 'subscribe') {");
    dit(/\n\s*await retirerAppareilAilleurs\(sub\.endpoint\);/.test(abo) && !/if \([^)]*\) await retirerAppareilAilleurs/.test(abo), 'D2 la route le fait à CHAQUE abonnement réussi (un retrait perdu se rattrape au suivant)');
    const un = corps(route, "if (body.action === 'unsubscribe') {"); let liste = null; const rep = { status: () => rep, json: vide };
    await faire('return (async () => {' + un + '})()', { body: { action: 'unsubscribe', tous: true }, res: rep, echec: vide, modifierSubs: async (f) => { liste = f([e('a'), e('b')]); return { ok: true, subs: [] }; } });
    dit(Array.isArray(liste) && !liste.length, 'D2 « partout » vide la liste du compte', liste);
    const p = corps(REG, 'const seDeconnecterPartout = async () => {'); dit(p.indexOf('tous: true') > 0 && p.indexOf('tous: true') < p.indexOf('deconnecterPartout({'), 'D2 « Se déconnecter partout » le demande AVANT de fermer les sessions');
    // (29 déc., revue api) Les connexions Claude (jeton signé par VRM, que la fermeture des sessions ne coupe pas) : coupées AVANT.
    { const i = p.search(/appelClaude\('POST', \{ action: 'tout' \}\)/); dit(i > 0 && i < p.indexOf('deconnecterPartout({'), 'D2c « Se déconnecter partout » coupe aussi ses connexions Claude, AVANT de fermer les sessions'); }
  });
  await bloc('D3', async () => {
    const i = REG.indexOf("for (let i = 0; RETOUR_ABONNEMENT === 'merci'"), deb = REG.lastIndexOf('(async () => {', i); const publies = []; let n = 0;
    await faire('return ' + corps(REG.slice(deb), '(async () => {') + ')()', { mort: false, RETOUR_ABONNEMENT: 'merci', lireAbonnement: async () => ({ actif: ++n > 2 }), setTimeout: (f) => f(), setE: vide, publierAbonnement: (x) => publies.push(x), lireFactures: vide, setFx: vide });
    dit(publies.length === 1 && publies[0].actif === true, 'D3 la confirmation lue au retour de Stripe est publiée à toute l’app', publies);
  });
  await bloc('D4', async () => {
    ls.removeItem(P.CLE_PUSH_COUPE); abonne = faireSub(); Notification.permission = 'granted';
    await faire(corps(REG, 'const disable = async () => {') + '; return disable;', { poserPushCoupe: P.poserPushCoupe, setState: vide, setMsg: vide, tr, enTeteSession: () => ({}), fetch: async () => ({ ok: true }), navigator: globalThis.navigator })();
    dit(P.pushCoupeIci() && abonne === null, 'D4 « Désactiver » se retient sur l’appareil');
    dit(/permission === 'granted' && !pushCoupeIci\(\)\) \{/.test(MAIN) && (MAIN.match(/pushManager\.subscribe/g) || []).length === 1, 'D4 l’ouverture ne réabonne pas un appareil coupé');
    dit(/KEEP_ON_SWITCH = \[[^\]]*'vrm_push_coupe'/.test(APP), 'D4 le choix reste après une déconnexion');
    dit(['src/ecrans/Reglages.jsx', 'src/AppInstallable.jsx', 'src/accueilNouveaux/AccueilNouveaux.jsx'].every((p) => /poserPushCoupe\(false\)/.test(lire(p))), 'D4 chaque acceptation le lève');
  });
  await bloc('D5', async () => {
    const ec = {}, cible = { addEventListener: (k, f) => (ec[k] = ec[k] || new Set()).add(f), removeEventListener: (k, f) => ec[k] && ec[k].delete(f) };
    globalThis.addEventListener = cible.addEventListener; globalThis.removeEventListener = cible.removeEventListener; def('document', { ...cible, visibilityState: 'visible' });
    const { surRetour } = await imp('src/relireAuRetour.js'); let n = 0; const stop = surRetour(() => n++, { attente: 10, ecart: 40 }), jouer = (k) => [...(ec[k] || [])].forEach((f) => f());
    jouer('focus'); jouer('visibilitychange'); jouer('vrm:ext'); await dors(30); const un = n; jouer('vrm:ext'); await dors(80); const deux = n; stop(); jouer('focus'); await dors(40);
    dit(un === 1 && deux === 2 && n === 2, 'D5 retour sur l’onglet et signal de l’extension : UNE relecture par rafale, plus rien après l’écran', [un, deux, n]);
    // les deux lectures branchées, exécutées avec un React minimal
    const jouerHook = async (src, debut, nom, args, env) => { let v; const posees = []; let rejouer; const React = { useState: () => [undefined, (x) => { v = typeof x === 'function' ? x(v) : x; posees.push(v); }], useEffect: (f) => f() };
      faire(corps(src, debut).replace('export ', '') + `; return ${nom};`, { React, surRetour: (f) => { rejouer = f; return vide; }, ...env })(...args); await dors(5); if (rejouer) rejouer(); await dors(5); return posees; };
    let t = 0; const a = await jouerHook(lire('src/premiersPas/usePremiersPas.js'), "function useLu(lire, actif, ext = 'maj') {", 'useLu', [async () => (++t === 1 ? 'jamais lu' : 'lu'), true], {}); dit(a.join() === 'jamais lu,lu', 'D5 l’étape de Premiers pas se coche au retour', a);
    let k = 0; const forces = []; const b = await jouerHook(lire('src/brancher/useBrancher.js'), 'export function useLectures(actif = true) {', 'useLectures', [true], { lusCompteVinted: (d) => (d && d.by ? d.by : null), lireCapturesDetail: async (o) => { forces.push(!!(o && o.force)); return ++k === 1 ? { by: 1 } : null; } }); dit(k === 2 && forces.join() === 'false,false' /* 30 déc. : le memo est déjà oublié au signal, `force` cassait le partage */ && b[b.length - 1] === 1, 'D5 les dates de lecture aussi, sans mémoire ; ratée ⇒ on garde ce qu’on savait', [k, forces, b]);
  });
  await bloc('D6', async () => {
    const jouer = async (r) => { let l = [{ vinted_user_id: '1' }, { vinted_user_id: '2' }]; const dits = []; await faire(corps(REG, 'const disconnectAccount = async (acc) => {') + '; return disconnectAccount;', { deleteVintedAccount: async () => r, setRemoving: vide, askConfirm: async () => true, confirm: () => true, accountName: () => 'x', tr, toast: (m) => dits.push(m), setAccounts: (f) => { l = f(l); } })({ vinted_user_id: '1', login: 'x' }); return [l.length, dits]; };
    const rate = await jouer({ ok: false }), bon = await jouer({ ok: true, memo: true });
    dit(rate[0] === 2 && rate[1][0] === 'td.echecSuppressionReessaie', 'D6 suppression ratée : dite, et le compte reste à l’écran', rate); dit(bon[0] === 1, 'D6 suppression faite : il part', bon);
  });
  await bloc('D7', async () => {
    const jouer = async (reponse, sansPush) => { const etats = [], ranges = []; let fini = 0, ouvert = 0; const nav = { serviceWorker: { ready: Promise.resolve(sansPush ? {} : reg) } }, q = corps(ACC, 'export function QuestionNotifs({ mode, moment, deps, onFini }) {');
      const code = corps(ACC, 'async function activerNotifs(enTeteSession) {') + ';' + q.slice(q.indexOf('const repondre'), q.indexOf('const non =')) + '; return oui;';
      await faire(code, { navigator: nav, poserPushCoupe: vide, cleVapid: vide, VAPID_PUBLIC_KEY: '', fetch: async () => { if (reponse === 'coupe') throw new Error('x'); return { ok: reponse }; }, deps: { save: (k, v) => ranges.push([k, v]) }, CLE_NOTIFS_DEMANDE: 'q', marqueurNotifs: (r) => r, moment: 'm', setEtat: (e) => etats.push(e), onFini: () => fini++, ouvrirChoixNotifs: () => ouvert++ })();
      return { etats, ranges, fini, ouvert }; };
    for (const [n, a] of [['base en panne', [false]], ['réseau coupé', ['coupe']], ['navigateur sans push', [true, true]]]) { const x = await jouer(...a); dit(x.etats.pop() === 'panne' && !x.ranges.length && !x.fini && !x.ouvert, `D7 ${n} : rien n’est rangé « oui », la question reste`, x); }
    const x = await jouer(true); dit(x.fini === 1 && x.ouvert === 1 && x.ranges[0][1] === 'oui', 'D7 enregistré : fermée, « Tes notifications » s’ouvre', x);
    dit(/etat !== 'panne'/.test(ACC) && ['fr', 'en', 'es', 'it', 'de'].every((l) => /"nouveaux\.notifs\.panne"/.test(lire(`src/i18n/langues/${l}/nouveaux.js`))), 'D7 la raison et « Réessayer » s’affichent, en cinq langues');
  });
  await bloc('D8', async () => {
    // (30 déc.) La fonction a pris un second argument `{ direct }` (« Résilier mon abonnement » du Menu, sans détour par la pause) :
    // l'ancre suit la signature, et les DEUX chemins (essai ; abonné arrivé du Menu) doivent publier la réponse brute.
    const R8 = corps(REG, 'const resilierOuReprendre = async (reprendre, { direct = false } = {}) => {') + '; return resilierOuReprendre;';
    const jouer8 = async (enEssai, opts) => { const publies = [], posees = [], relus = [], pauses = []; await faire(R8, { e: { plan: 'pro', planPaye: 'pro', finPeriode: '2027-01-01' }, eLu: { plan: null, planPaye: 'pro', finPeriode: '2027-01-01' }, jusquA: (f) => f, relireAbo: () => relus.push(1), enEssai, proposerPause: async () => { pauses.push(1); return true; }, etatAbonnement: () => ({ etat: enEssai ? 'essai' : 'actif' }), dateLisible: String, askConfirm: async () => true, tr, setOccupe: vide, setMsg: vide, toast: vide, choisirResiliation: async () => ({ ok: true, annuleFinPeriode: true }), setE: (x) => posees.push(typeof x === 'function' ? x({ plan: 'pro' }) : x), publierAbonnement: (x) => publies.push(x) })(false, opts); return { publies, posees, relus, pauses }; };
    const brut = (j) => j.publies.length === 1 && j.publies[0].annuleFinPeriode === true && j.publies[0].plan === null && j.publies[0].planPaye === 'pro' && j.publies[0].finPeriode === '2027-01-01' && j.posees.length === 1 && j.relus.length === 1;
    const a8 = await jouer8(true), b8 = await jouer8(false, { direct: true });
    dit(brut(a8), 'D8 résilié : la réponse BRUTE publiée (jamais la vue `avecPlanPaye`, 29 déc.), puis relue ; le bandeau ne promet plus de prélèvement', a8.publies);
    dit(brut(b8) && b8.pauses.length === 0, 'D8 résilié depuis le Menu (`direct`) : pas de détour par la pause, la même réponse brute publiée puis relue', b8);
  });
  await bloc('D9', async () => {
    const jouer = async (l, geste) => { const dits = [], listes = []; await faire(corps(REG, 'const refreshAccounts = async (geste) => {') + '; return refreshAccounts;', { fetchVintedAccounts: async () => l, setAccounts: (x) => listes.push(x), setLoading: vide, tr, toast: (m) => dits.push(m) })(geste); return [dits.join(), listes.length]; };
    const a = await jouer(null, true), b = await jouer([], true), c = await jouer(null);
    dit(a[0] === 'td.cpt.relirePanne' && a[1] === 0, 'D9 « Actualiser » raté : dit, la liste reste', a); dit(b[0] === 'td.cpt.relireOk', 'D9 réussi : dit', b); dit(c[0] === '', 'D9 la lecture à l’ouverture ne dit rien'); dit(/refreshAccounts\(true\)/.test(REG), 'D9 le bouton est un geste');
  });

  if (process.argv.includes('--prouve')) {
    const M = [['src/App.jsx', 'j.user ? utilisateurDe(j.user)', 'j.user ? { id: j.user.id, email: j.user.email }'], ['src/App.jsx', '{ ...utilisateurDe(j), _totp', '{ id: j.id, email: j.email, _totp'], ['src/App.jsx', 'user: utilisateurDe(me), ...(me', 'user: { id: me.id }, ...(me'], ['src/App.jsx', '  completerUtilisateur();\n', ''], ['src/App.jsx', '|| me.id !== uid || !me.created_at', '|| !me.created_at'],
      ['public/recuperation.js', "'groupe'])", "])"], ['src/App.jsx', '.then(fermer, fermer)', ''], ['src/App.jsx', 'if (appareilPeutSonner()) depart', 'if (false) depart'], ['src/pushAppareil.js', 'if (sub) envois', 'if (false) envois'], ['src/pushAppareil.js', 'return auPlus(travail, ms)', 'return travail'],
      ['api/_lib/push.js', "reste.length === d.subs.length) break;\n        const w", "true) break;\n        const w"], ['api/_lib/push.js', 'if (Array.isArray(faits) && faits.length > 0) { n++; break; }', 'n++; break;'], ['api/_lib/push.js', 'data: { ...d, subs: reste', 'data: { subs: reste'], ['api/push.js', '      await retirerAppareilAilleurs(sub.endpoint);', '      if (r.ecrit) await retirerAppareilAilleurs(sub.endpoint);'], ['api/push.js', 'body.tous === true', 'false'], ['src/ecrans/Reglages.jsx', 'tous: true', 'tous: false'],
      ['src/ecrans/Reglages.jsx', "=== 'merci') publierAbonnement(x)", "=== 'merci') void (x)"], ['src/ecrans/Reglages.jsx', 'poserPushCoupe(true)', 'void 0'], ['src/main.jsx', ' && !pushCoupeIci()', ''], ['src/App.jsx', ", 'vrm_push_coupe']", ']'], ['src/AppInstallable.jsx', 'poserPushCoupe(false)', 'void 0'],
      ['src/relireAuRetour.js', '|| t) return', ') return'], ['src/premiersPas/usePremiersPas.js', 'surRetour(() => tour(true))', '(() => {})'], ['src/brancher/useBrancher.js', 'surRetour(() => tour(true))', '(() => {})'], ['src/ecrans/Reglages.jsx', "'err'); return; }   // (28 déc.) rien de supprimé", "'err'); }   // (28 déc.) rien de supprimé"],
      ['src/accueilNouveaux/AccueilNouveaux.jsx', "return r.ok ? 'ok' : 'panne';", "return 'ok';"], ['src/accueilNouveaux/AccueilNouveaux.jsx', "if (!reg || !reg.pushManager) return 'panne'", "if (!reg || !reg.pushManager) return 'ok'"], ['src/accueilNouveaux/AccueilNouveaux.jsx', "if (r === 'panne') { setEtat('panne'); return; }", ''], ['src/ecrans/Reglages.jsx', 'setE(x); publierAbonnement(x); }\n    relireAbo();', 'setE(x); }\n    relireAbo();'], ['src/ecrans/Reglages.jsx', 'if (!reprendre && !enEssai && !direct) {', 'if (!reprendre && !enEssai) {'], ['src/ecrans/Reglages.jsx', 'if (geste === true) toast', 'if (false) toast'], ['src/ecrans/Reglages.jsx', 'refreshAccounts(true)', 'refreshAccounts()']];
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18d-')); for (const x of ['src', 'api', 'public/recuperation.js', 'package.json', 'scripts/audit-v18-demarrage.cjs']) fs.cpSync(path.join(R, x), path.join(d, x), { recursive: true }); fs.symlinkSync(path.join(R, 'node_modules'), path.join(d, 'node_modules'));
    for (const [f, a, b] of M) { const p = path.join(d, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { dit(false, 'mutation pas posée : ' + a); continue; } fs.writeFileSync(p, s.replace(a, () => b)); const r = cp.spawnSync('node', [path.join(d, 'scripts/audit-v18-demarrage.cjs')], { encoding: 'utf8' }); fs.writeFileSync(p, s); dit(r.status === 1 && r.stdout.includes('❌'), 'mutation rouge : ' + f + ' · ' + a.slice(0, 60)); }
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-demarrage : ${ok} vérifiés, ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
