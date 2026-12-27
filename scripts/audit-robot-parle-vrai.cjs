#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  26 déc. (robot-parle-vrai) — Julien : « le robot parle toujours, j'espère il dit pas de la merde ou des fausses annonces ?
//  Parce qu'il dit beaucoup de la merde quand même, le petit robot. »
//  Chaque défaut ci-dessous a été ENTENDU en faisant parler le robot sur une copie de vraies lectures ; il est rejoué ici avec des
//  données INVENTÉES de même forme (le dépôt est public). On EXÉCUTE le vrai `background.js` et les vraies règles de l'app.
//    F — l'extension : ce qu'elle annonce après une lecture (robot de la page, île de l'app, notification du téléphone) ;
//    G — l'île du guide · C — les notifications du conseiller · V — la bulle « vente lue » · J — la voix du journal.
//    node scripts/audit-robot-parle-vrai.cjs [--arbre <dossier>]   (--arbre : le code d'avant, pour la preuve : il doit être ROUGE)
//    --prouve : réaffaiblit chaque règle, une par une ⇒ chaque mutation doit être rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const R = arg('--arbre') ? path.resolve(arg('--arbre')) : path.join(__dirname, '..');
const MUTATIONS = {
  langue: ['fond', "if (a && b && a !== b) g = b === \"finie\"", "if (e0 && e1 && e0 !== e1) g = b === \"finie\""],
  annulee: ['fond', 'rcVivante = (sorte, etat) => !(', 'rcVivante = (sorte, etat) => true || !('],
  vieille: ['fond', 'nouveaux.filter((id) => GARDES_APP.rcRecent(parId.get(id), now) && ', 'nouveaux.filter((id) => '],
  etatvieux: ['fond', 'const vieux = !(now - Number(', 'const vieux = false && !(now - Number('],
  comptes: ['fond', 'if (!cx && jamaisVu && avant && avant !== c)', 'if (!cx && avant && avant !== c)'],
  bruit: ['fond', 'const aVoix = phrases ? phrases.filter((ph) => GARDES_APP.rcAVoix(ph)) : null;', 'const aVoix = phrases;'],
  inutile: ['src/robot/parole.js', "if (f.utile !== 'geste' && f.utile !== 'evenement') return 'inutile';", ''],
  doublon: ['src/robot/parole.js', "if (d.sujets.has(sujetDe(f.id))) return 'deja-dit';", ''],
  plafond: ['src/robot/parole.js', "if (d.n >= PAROLES_JOUR) return 'plafond';", ''],
  frais: ['src/robot/parole.js', "Number.isFinite(t) && t > 0 && maintenant - t < ms && t - maintenant < 3600e3", 'Number.isFinite(t)'],
};
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0; try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    if (code) rouges++;
    console.log(`${code ? '✅' : '❌'} mutation « ${nom} » ${code ? 'passe au rouge' : 'reste VERTE'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
const mut = arg('--mutation');
let SRC = path.join(R, 'vinted-sync-extension', 'background.js'), DOSSIER = path.join(R, 'src'), tmp = '';
if (mut) {
  const [ou, de, vers] = MUTATIONS[mut] || (console.log('mutation inconnue'), process.exit(2));
  const f = ou === 'fond' ? SRC : path.join(R, ou), s = fs.readFileSync(f, 'utf8');
  if (s.split(de).length !== 2) { console.log(`❌ ancre de « ${mut} » trouvée ${s.split(de).length - 1} fois`); process.exit(0); }   // 0 ⇒ « reste verte » : la preuve échoue
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-parle-'));
  if (ou === 'fond') { SRC = path.join(tmp, 'background.js'); fs.writeFileSync(SRC, s.replace(de, vers)); } else {
    DOSSIER = path.join(tmp, 'src'); fs.mkdirSync(DOSSIER); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    for (const d of ['robot', 'conseils', 'fiabilite', 'i18n']) fs.cpSync(path.join(R, 'src', d), path.join(DOSSIER, d), { recursive: true });
    for (const x of fs.readdirSync(path.join(R, 'src'))) if (/\.js$/.test(x)) fs.copyFileSync(path.join(R, 'src', x), path.join(DOSSIER, x));
    fs.symlinkSync(path.join(R, 'api'), path.join(tmp, 'api')); fs.symlinkSync(path.join(R, 'node_modules'), path.join(tmp, 'node_modules'));
    fs.writeFileSync(path.join(tmp, ou), s.replace(de, vers));
  }
}
process.on('exit', () => { if (tmp) try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)) : ''}`); };
const J = 864e5, H = 36e5, T0 = Date.parse('2026-12-10T11:00:00Z');
const net = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

(async () => {
  // ── F · L'EXTENSION ─────────────────────────────────────────────────────────────────────────────────────────────────
  const monter = () => {
    const store = {}, app = [];
    const f = faireFond({ src: SRC, store, lignes: {} });
    vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return globalThis.__t || r(); }; })();', f.ctx);
    f.ctx.notifierApp = (m) => { app.push(m); };
    const pousses = []; f.ctx.pousserCapte = (p, c, s, ids) => { pousses.push(...ids.map((id) => s + ':' + id)); return Promise.resolve(null); };
    const lire = async (t, uid, type, l) => {
      f.ctx.__t = t; store.vrmRobotLus = []; app.length = 0; pousses.length = 0;
      await f.ctx.capteVinted(uid, type, type === 'listings' ? { items: l } : { my_orders: l });
      for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 3));
      await f.ctx._robotLuFil; await f.ctx._robotJournalFil;
      const dits = (store.vrmRobotLus || []).flatMap((x) => (x.tx ? x.tx.fr.map(net) : x.calme ? ['Tout est à jour'] : [`Lu : ${x.lus} ${x.s} (+${x.nv == null ? '—' : x.nv})`]));
      const lots = app.filter((m) => m && m.type === 'capte' && m.lot).map((m) => m.lot);
      return { dits, lots, nLot: lots.length ? Object.values(lots[lots.length - 1].n || {}).reduce((a, b) => a + b, 0) : 0, pousses: pousses.slice(),
        journal: (store.vrmRobotJournal || []).filter((e) => e.k === 'change').map((e) => e.v.ph.s + ':' + e.v.ph.g) };
    };
    return { lire };
  };
  const FIN = "Commande finalisée - l'acheteur a validé la commande", ROUTE = "Commande expédiée et en cours d'acheminement !";
  const v = (tx, t, etat = ROUTE, titre = 'Veste inventée ' + tx) => ({ transaction_id: tx, title: titre, price: { amount: '40.0', currency_code: 'EUR' }, status: etat, date: new Date(t).toISOString() });
  const vieilles = [1, 2, 3, 4, 5].map((k) => v(1000 + k, T0 - (60 + k) * J, FIN));
  console.log('\nF · Ce que dit l’extension après une lecture');
  {
    const { lire } = monter();
    const d = await lire(T0 - J, '11', 'orders_sold', vieilles);
    dit(!d.dits.some((x) => /^Lu :/.test(x)), 'F1 le point de départ : aucun « Lu : 5 ventes (+—) »', d.dits);
    const r = await lire(T0, '11', 'orders_sold', vieilles);
    dit(!r.dits.length, 'F2 rien de neuf dans UNE liste d’UN compte ⇒ il se tait (jamais « Tout est à jour »)', r.dits);
    const EN = { [FIN]: 'Order completed successfully. The buyer accepted the item.' };
    const e = await lire(T0 + H, '11', 'orders_sold', vieilles.map((o) => ({ ...o, status: EN[o.status] })));
    dit(!e.dits.length && !e.journal.length, 'F3 la même liste relue en anglais ⇒ aucun changement (ni dit, ni noté)', { dits: e.dits, journal: e.journal });
    const n = await lire(T0 + 2 * H, '11', 'orders_sold', [v(2001, T0 + H, ROUTE, 'Manteau inventé'), ...vieilles]);
    dit(n.dits.length === 1 && n.dits[0] === '1 nouvelle vente : Manteau inventé, 40 €' && n.pousses.length === 1, 'F4 une VRAIE vente du jour est toujours dite, une fois, et poussée', n);
  }
  {
    const { lire } = monter();
    await lire(T0 - 40 * J, '12', 'orders_sold', vieilles);
    const neuves = Array.from({ length: 30 }, (_, k) => v(3000 + k, T0 - (3 + k) * J, k > 12 ? FIN : ROUTE)), jour = v(3999, T0 - 5 * H, ROUTE, 'Sac inventé');
    const r = await lire(T0, '12', 'orders_sold', [jour, ...neuves, ...vieilles]);
    dit(r.dits.length === 1 && r.dits[0] === '1 nouvelle vente : Sac inventé, 40 €', 'F5 un compte rouvert après 40 jours ⇒ la vente du jour seule, jamais « 31 nouvelles ventes »', r.dits);
    dit(r.pousses.length === 1 && r.nLot <= 1, 'F6 ni l’île de l’app ni le téléphone n’annoncent les 30 anciennes', { pousses: r.pousses.length, lot: r.nLot });
  }
  {
    const { lire } = monter();
    await lire(T0 - J, '13', 'orders_sold', vieilles); await lire(T0 - J, '13', 'orders_purchased', vieilles);
    const r = await lire(T0, '13', 'orders_sold', [v(4001, T0 - 3 * H, 'Remboursement effectué'), v(4002, T0 - 4 * H, 'Canceled. Refund processed.'), ...vieilles]);
    dit(!r.dits.length && !r.pousses.length && !r.nLot, 'F7 une vente déjà annulée quand on la lit n’est jamais « 1 nouvelle vente »', r);
    const a = await lire(T0, '13', 'orders_purchased', [v(4003, T0 - 3 * H, 'Remboursement validé'), ...vieilles]);
    dit(!a.dits.length && !a.nLot, 'F8 un achat remboursé n’est jamais « 1 nouvel achat »', a);
  }
  {
    const { lire } = monter();
    const x = v(5001, T0 - 6 * J), y = v(5002, T0 - 6 * J, ROUTE, 'Robe inventée');
    await lire(T0 - J, '14', 'orders_sold', [x, y]);
    const m = await lire(T0, '14', 'orders_sold', [{ ...x, status: 'Commande livrée !' }, y]);
    dit(!m.dits.length && m.journal.includes('ventes:etat'), 'F9 « Vente mise à jour (Commande livrée !) » : dans son journal, plus à voix haute', m);
    const z = await lire(T0 + H, '14', 'orders_sold', [{ ...x, status: FIN }, { ...y, status: 'Remboursement effectué' }]);
    dit(z.dits.length === 2 && /argent reçu/.test(z.dits[0]) && /annulée : Robe inventée/.test(z.dits[1]), 'F10 l’argent reçu et l’annulation sont dits, en clair', z.dits);
  }
  {
    const { lire } = monter();
    const x = v(6001, T0 - 9 * J);
    await lire(T0 - 8 * J, '15', 'orders_sold', [x]);
    const r = await lire(T0, '15', 'orders_sold', [{ ...x, status: FIN }]);
    dit(!r.dits.length, 'F11 un état rangé il y a 8 jours ⇒ point de départ, en silence', r.dits);
  }
  {
    const { lire } = monter();
    const an = (k, o) => ({ id: 700 + k, title: 'Pull inventé ' + k, price: { amount: '20.0', currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - 30 * J) / 1000), ...o });
    await lire(T0 - J, '16', 'listings', [an(1), an(2)]); await lire(T0 - J, '17', 'listings', [an(3)]);
    const r = await lire(T0, '16', 'listings', [an(1, { is_hidden: true }), an(2, { price: { amount: '18.0', currency_code: 'EUR' } })]);
    dit(!r.dits.length && !r.nLot, 'F12 revenir sur un compte déjà connu : ni « 2 annonces lues », ni « prix changé » qu’il vient de poser', r);
    dit(r.journal.includes('annonces:pause') && r.journal.includes('annonces:prix'), 'F13 … et tout reste dans son journal', r.journal);
  }

  // ── L'APP ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  const charger = async (rel) => import(pathToFileURL(path.join(DOSSIER, rel)).href);
  const G = await charger('robot/guide.js'), P = await charger('robot/profil.js'), A = await charger('robot/anomalies.js');
  const M = await charger('conseils/moteur.js'), REG = await charger('conseils/regles.js'), S = await charger('conseils/sources.js');
  const parole = fs.existsSync(path.join(DOSSIER, 'robot/parole.js')) ? await charger('robot/parole.js') : null;
  const uids = ['101', '102', '103', '104', '105', '106', '107', '108', '109'];
  const comptes = (dernier, autres) => uids.map((uid, i) => ({ uid, login: 'boutique' + i, lu: i ? T0 - autres * J : T0 - dernier * J, achats: i ? T0 - autres * J : T0 - dernier * J }));
  const profil = (o = {}) => P.profilVendeur({ vinted: uids.map((uid) => ({ uid, login: 'b' + uid, pro: true })), sites: { vinted: { etat: 'relie' }, leboncoin: { etat: 'relie' }, vestiaire: { etat: 'non' }, ebay: { etat: 'relie' } },
    outils: { kops: { etat: 'relie', achats: 12 }, vtools: null }, ext: 'ok', inscritLe: T0 - 200 * J, plateformes: ['vinted'], usage: { journee: 90, annonces: 50 }, ...o }, T0);
  // Tout ce que l'île dirait en `jours` jours, sur chaque écran, au rythme réel (un tour toutes les 4 h, sa mémoire gardée).
  const ecouter = (entree, { p = profil(), jours = 1, t0 = T0, m0 = null } = {}) => {
    let m = m0 || G.normaliserGuide(null); const out = [];
    for (let t = t0; t < t0 + jours * J; t += 4 * H) for (const ecran of ['journee', 'annonces', 'ventes', 'achats', 'compta']) {
      const cs = G.candidats({ profil: p, anomaliesEntree: typeof entree === 'function' ? entree(t) : entree, maintenant: t });
      m = G.noterVu(m, cs, t - 2 * H);
      const x = G.choisir({ candidats: cs, memoire: m, ecran, maintenant: t, calme: true });
      if (x) { out.push(x.id); m = G.repondre(m, x, 'dit', t); }
    }
    return { out, m };
  };
  console.log('\nG · L’île du robot qui guide');
const unSeul = ecouter((t) => ({ comptes: comptes(0, 6).map((c, i) => (i ? c : { ...c, lu: t - 2 * H, achats: t - 2 * H })) }), { jours: 7 }).out;
  dit(!unSeul.length, 'G1 neuf comptes, un seul ouvert : pas un message par compte « plus lu », ni « Bravo, 9 comptes reliés »', unSeul);
  const FR = (await charger('i18n/langues/fr/robotGuide.js')).default;
  dit(!Object.entries(FR).some(([k, t]) => /^rg\..*\.(t1|p)$/.test(k) && /jamais ouvert|VRM lit \{n\}/.test(typeof t === 'string' ? t : JSON.stringify(t))), 'G2 aucune phrase n’affirme « tu n’as jamais ouvert … » ni « VRM lit 9 comptes »');
  const arret = ecouter((t) => ({ comptes: comptes(3, 6) }), { jours: 5 });
  dit(arret.out.length === 1 && arret.out[0] === 'lecture-arretee', 'G3 plus AUCUN compte lu depuis 3 jours ⇒ UN message, une fois', arret.out);
  const colis = (arr, at) => ({ at, colis: arr.map(([id, a]) => ['', a, 'x', 'e:' + id]) });
  dit(!A.anomaliesDe({ retirer: colis([['P1', T0 - 47 * J]], T0 - 40 * J) }, T0).length, 'G4 la liste des colis a 40 jours ⇒ rien n’est dit des colis « au point »', A.anomaliesDe({ retirer: colis([['P1', T0 - 47 * J]], T0 - 40 * J) }, T0).map((x) => x.vars));
  const g1 = ecouter((t) => ({ retirer: colis([['P1', T0 - 30 * J], ['P2', T0 - 29 * J]], t) }));
  const g2 = ecouter((t) => ({ retirer: colis([['P2', T0 - 29 * J]], t) }), { t0: T0 + 2 * J, m0: g1.m });
  dit(g1.out.length === 1 && !g2.out.length, 'G5 un colis de moins dans la liste ne redit pas les autres', { avant: g1.out, apres: g2.out });
  const jourIso = (n) => new Date(T0 + n * J).toISOString().slice(0, 10);
  const post = (n, at, ventes = T0 - H) => ({ aposter: { at, liste: [{ num: '12', uid: '101', jour: jourIso(n), bord: false, estimee: false }] }, comptes: [{ uid: '101', lu: T0 - H, achats: T0 - H, ventes }] });
  dit(!A.anomaliesDe(post(-5, T0), T0).length && !A.anomaliesDe(post(0, T0 - 2 * J), T0).length && A.anomaliesDe(post(1, T0), T0).length === 1, 'G6 « à envoyer bientôt » : aujourd’hui ou demain, d’après la liste du jour — pas une date passée ni une liste de deux jours');
  dit(!A.anomaliesDe(post(1, T0, T0 - 5 * J), T0).length, 'G7 … et jamais d’après des ventes pas relues depuis 5 jours (le colis est peut-être parti)');

  console.log('\nC · Les notifications du robot qui conseille');
  const pub = (o) => ({ at: T0, ...o });
  const conseil = (ing, { memoire = null, ecran = 'journee', maintenant = T0 } = {}) => {
    const d = { ...S.donneesRobot({ pret: true, notifs: [], pubs: {}, comptes: [], chiffres: {}, extensionPosee: true, ...ing }, maintenant), ...(ing.donnees || {}) };
    const l = M.conseiller({ donnees: d, regles: REG.REGLES, ecran, memoire: null, maintenant }).liste;
    return parole ? (parole.conseilADire(l, { memoire, maintenant }) ? [parole.conseilADire(l, { memoire, maintenant }).id] : []) : l.map((x) => x.id);
  };
  const prix = { pubs: { 'achats-sans-prix': { n: 184, at: T0 } } };
  dit(!conseil(prix).length, 'C1 « 184 articles sans prix d’achat » : plus poussé (reproche récurrent)', conseil(prix));
  dit(!conseil({ chiffres: { 'annonces.prixMini': { offresAuto: true, nbMini: 2, total: 40 }, 'coque.extension': 'absente' }, comptes: [{ uid: '102', login: 'b', jours: 6 }] }).length, 'C2 prix mini, extension absente de CE navigateur, compte pas relu : à sa demande', conseil({ chiffres: { 'annonces.prixMini': { offresAuto: true, nbMini: 2, total: 40 }, 'coque.extension': 'absente' } }));
  dit(!conseil({ aposter: pub({ total: 5, enRetard: 0, liste: [{ uid: '101', jour: jourIso(4) }] }) }).length, 'C3 « 5 colis à envoyer », le premier dans 4 jours : l’écran le montre, il se tait');
  dit(conseil({ aposter: pub({ total: 5, enRetard: 0, liste: [{ uid: '101', jour: jourIso(1) }] }) }).join() === 'colis-envoyer', 'C4 le premier est pour demain ⇒ il le dit', conseil({ aposter: pub({ total: 5, enRetard: 0, liste: [{ uid: '101', jour: jourIso(1) }] }) }));
  const vieilles2 = { aposter: pub({ total: 2, enRetard: 1, liste: [{ uid: '102', jour: jourIso(-9), retard: true }, { uid: '102', jour: jourIso(1) }] }), comptes: [{ uid: '102', login: 'b', jours: 12 }] };
  dit(!conseil(vieilles2).length, 'C4b « 2 colis en retard » d’après des ventes pas relues depuis 12 jours : peut-être partis, il se tait', conseil(vieilles2));
  dit(!conseil({ donnees: { offres: { n: 12, recentes: 0, sig: 'x' } } }).length, 'C5 « 12 offres attendent » dont aucune de moins de 48 h : expirées, il se tait', conseil({ donnees: { offres: { n: 12, recentes: 0, sig: 'x' } } }));
  dit(!conseil({ notifs: [{ dv: true, n: 3, tab: 'leboncoin', vieux: true }] }).length && conseil({ notifs: [{ dv: true, n: 3, tab: 'leboncoin' }] }).join() === 'vendu-en-ligne', 'C6 « encore en ligne ailleurs » : seulement si l’autre site a été relu depuis moins de 3 jours', conseil({ notifs: [{ dv: true, n: 3, tab: 'leboncoin', vieux: true }] }));
  const tout = { aposter: pub({ total: 2, enRetard: 1, liste: [] }), retirer: pub({ total: 2, urgents: 1, colis: [] }), notifs: [{ dv: 'num', n: 1 }] };
  dit(conseil(tout).length === 1, 'C7 trois choses à la fois ⇒ UN message, la plus pressée (plus de « 3 notifications »)', conseil(tout));
  if (parole) {
    let m = parole.noterSujet(null, 'vente-sans-bordereau', T0);
    dit(conseil({ aposter: pub({ total: 2, enRetard: 1, liste: [] }) }, { memoire: m }).length === 0, 'C8 « à envoyer » déjà dit aujourd’hui par l’île ⇒ pas une deuxième fois');
    m = parole.noterSujet(m, 'numeros-double', T0);
    dit(!conseil(tout, { memoire: m }).length && conseil(tout, { memoire: m, maintenant: T0 + 6 * H }).length === 0, 'C9 deux messages par jour au plus, toutes voix confondues');
  } else dit(false, 'C8-C9 aucune mémoire commune : trois voix redisent « à envoyer » le même jour');

  console.log('\nV · La bulle « vente lue » de l’écran Ventes · J · la voix du journal');
  const vl = fs.readFileSync(path.join(DOSSIER, 'robot/VenteLue.jsx'), 'utf8');
  const corps = (/export function ventesAMontrer[\s\S]*?\n\}/.exec(vl) || [''])[0].replace('export ', ''), vms = (/const versMs = .*;/.exec(vl) || [''])[0];
  const aMontrer = new Function('evenementRecent', `${vms}\n${corps}\nreturn ventesAMontrer;`)(parole ? parole.evenementRecent : undefined);
  const rangs = [{ cle: 'a', tx: '1', vendueLe: T0 - 20 * J }, { cle: 'b', tx: '2', vendueLe: T0 - H }, { cle: 'c', tx: '3', vendueLe: T0 - 2 * H }];
  const vus = aMontrer(rangs, { amorce: T0 - 40 * J, vus: [] }, { maintenant: T0, dite: (t) => t === '3' }).map((r) => r.cle);
  dit(vus.join() === 'b', 'V1 une vente de 20 jours n’est pas « lue à l’instant » ; une vente déjà fêtée n’est pas redite', vus);
  const RJ = await charger('robotJournal.js');
  const parle = (k, x = {}) => RJ.rjParle({ k, v: x });
  dit(!['pause', 'prudence', 'plafond', 'plafond_jour', 'reprise', 'arret', 'verif_passee'].some((k) => parle(k)), 'J1 une pause « rien à faire, ça reprend seul » ou son propre arrêt ne se disent plus', ['pause', 'prudence', 'plafond', 'plafond_jour', 'reprise', 'arret', 'verif_passee'].filter((k) => parle(k)));
  dit(parle('verification') && parle('deconnecte') && parle('auto', { s: 'offre', pq: 'plancher' }) && !parle('auto', { s: 'favori', pq: 'favori_lance' }), 'J2 un geste attendu et une offre acceptée seule se disent ; chaque message d’une série qu’il a lancée, non');
  console.log('\nP · Le conseil du jour');
  const VR = await charger('robot/conseils/ventesRobot.js'), PB = await charger('robot/conseils/prixBas.js'), JR = await charger('robot/conseils/jour.js');
  const items = {}, txn = {}, releve = [], fiches = {};
  for (let k = 0; k < 24; k++) { const nike = k < 8, t = T0 - (2 + k) * J; items['i' + k] = { brand: nike ? 'Marque A' : 'Marque B', size: '40', createdTs: t - (nike ? 0.4 : 20) * J }; txn['t' + k] = { item: 'i' + k }; releve.push(['Vinted', '', 't' + k, t]); if (nike) fiches['i' + k] = { numero: String(k), recreeDe: 'v' + k }; }
  const vitesse = (o) => PB.partentTropVite(VR.ventesPourRobot({ releve, extras: { txn, items }, famDe: () => ({ famille: 'vetements' }), enLigneDe: (x) => x.createdTs, ...o }), T0);
  dit(vitesse({ fiches }) === null && (vitesse({ fiches: {} }) || {}).marque === 'Marque A', 'P1 des articles REPUBLIÉS la veille de leur vente ne « partent pas en moins d’un jour » ; de vraies ventes rapides, si', vitesse({ fiches }));
  const dc = { ventesFraiches: () => true, colis: pub({ liste: [{ uid: '101', jour: jourIso(1), estimee: false }] }) };
  const cj = (dejaDits) => (JR.choisirConseil({ donnees: dc, memoire: null, maintenant: T0, dejaDits }).conseil || {}).id;
  dit(cj(null) === 'colis-demain' && cj(new Set(['envoyer'])) === undefined, 'P2 « à déposer avant demain » : pas redit par le conseil du jour si l’île l’a dit', [cj(null), cj(new Set(['envoyer']))]);
  const choisi = JR.choisirConseil({ donnees: dc, memoire: null, maintenant: T0 }).memoire;
  const apresDepot = JR.choisirConseil({ donnees: { ...dc, colis: pub({ liste: [] }) }, memoire: choisi, maintenant: T0 + 3 * H }).conseil;
  dit(apresDepot === null, 'P3 le colis déposé à midi : « à déposer avant demain » disparaît', apresDepot);
  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('  ❌ l’audit tombe : ' + (e && e.stack || e)); process.exit(1); });
