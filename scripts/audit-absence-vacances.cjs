#!/usr/bin/env node
// audit-absence-vacances (22 déc. 2026, ext. 5.751.0, `absencevacances`) — LA RÉPONSE D'ABSENCE ET LE RETOUR DES VACANCES.
// Exécute la règle <absence-vacances-regle> ET `absenceTick` TELS QU'ILS SONT DANS background.js (vrai fond dans un vm,
// fausse base à état, gestes comptés), puis les règles de l'app (src/vacancesPartout.js) :
//  B1. le 1er passage du séjour NOTE les conversations, ne répond à personne (on ne répond qu'à ce qui arrive APRÈS) ;
//  B2. un acheteur écrit ⇒ SON texte, tel quel, UNE fois ; il réécrit ⇒ rien de plus ; une nouvelle conversation ⇒ une ;
//  B3. la mémoire « répondu » est écrite AVANT l'envoi (un worker tué ne rejoue jamais) ;
//  B4. rien : rentré, date passée, case décochée, texte vide, dernier message de lui, auteur pas su, boîte illisible ;
//  B5. l'arrêt : la réponse d'absence (et elle seule) passe « Tout en pause » quand c'est CELUI des vacances ; un arrêt
//      plus récent (carte du logo) l'arrête ; les autres gestes restent arrêtés (le vrai `compterActionUn`, en essai) ;
//  B6. app : texte (SON message, sinon la phrase de VRM), retour dû, annonces remises (« au moins », « — »), messages en
//      attente (lecture ratée ⇒ null), séjour normalisé (case allumée par défaut, retour seul éteint) ;
//  B7. rien n'est supprimé : aucun geste de suppression dans le chemin.
// --prouve : chaque garde affaiblie dans une copie ⇒ au moins un rouge. Données inventées (dépôt public).
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const iSrc = process.argv.indexOf('--src');
const F_BG = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(R, 'vinted-sync-extension/background.js');
const iApp = process.argv.indexOf('--app');
const F_APP = iApp > 0 ? path.resolve(process.argv[iApp + 1]) : path.join(R, 'src/vacancesPartout.js');
const iJsx = process.argv.indexOf('--jsx');
const F_JSX = iJsx > 0 ? path.resolve(process.argv[iJsx + 1]) : path.join(R, 'src/vacances/VacancesPartout.jsx');
const BG = fs.readFileSync(F_BG, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null ? ' — ' + d : '')); };

(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111', T = Date.now(), PARTI = T - 3600000, V = PARTI;
  const TEXTE = 'Je suis absent jusqu’au 5 janvier, je te réponds dès mon retour.';
  const msgA = (t, at = T - 60000) => ({ entity_type: 'message', created_at_ts: at == null ? null : Math.floor(at / 1000), entity: { user_id: 999, body: t } });
  const msgMoi = (t) => ({ entity_type: 'message', entity: { user_id: 111, body: t } });
  const sejourDe = (o = {}) => Object.assign({ du: '2026-12-22', au: '2099-01-05', message: TEXTE, texteAbsence: TEXTE, repondre: true, sites: { vinted: [UID], leboncoin: [], ebay: [], vestiaire: [] }, parti: { at: PARTI, avant: { vinted: { [UID]: false } }, lbc: {}, cmd: {} }, rentre: null }, o);
  const lignes = (convs, o = {}) => {
    const L = { main: { vrm_vacances_sejour: o.sejour === undefined ? sejourDe() : o.sejour, vinted_discretion: o.discretion || { tout: { on: true, at: V }, vacances: { on: true, at: V } } },
      ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((c) => ({ id: Number(c) })) } } };
    for (const [c, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + c] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(c), opposite_user: x.sansAuteur ? null : { id: 999, login: 'acheteur_' + c }, transaction: { id: 55, item_id: 7001 }, messages: x.msgs } } };
    return L;
  };
  const monter = (convs, o = {}) => {
    const Fd = faireFond({ src: F_BG, lignes: lignes(convs, o), connecte: UID, store: o.store || {} });
    const c = Fd.ctx, gestes = [];
    c.garde = async (u, a, op) => { if (!op || op.absence !== true) return { ok: false, code: 'test', error: 'sans le drapeau absence' }; return null; };
    c.secuGeste = async () => null;
    c.compterAction = async (u, p, n, e, op) => (op && op.absence === true ? { ok: true } : { ok: false, code: 'tout-arrete' });
    c.interfaceVinted = async (acc, g, dd) => {
      const memo = ((await c.chrome.storage.local.get('vrmAbsenceVacances')).vrmAbsenceVacances || {})[UID] || {};
      gestes.push({ g, conv: String(dd.conv), texte: dd.texte, noteAvant: !!(memo.r && memo.r[String(dd.conv)]) });
      return o.rep || { ok: true, status: 200 };
    };
    return { Fd, c, gestes };
  };
  const tick = async (m, n = 1) => { for (let i = 0; i < n; i++) await m.c.absenceTick(UID); };
  const conv = (m, id) => m.Fd.lignes['harvest_' + UID + '_conv_' + id].payload.conversation;

  console.log('── B1–B3 : une fois par conversation, après le départ seulement');
  let m = monter({ 81: { msgs: [msgA('Toujours dispo ?', PARTI - 60000)] }, 82: { msgs: [msgA('Bonjour'), msgMoi('Oui !')] } });
  if (!m.c.absenceTick) { dit(false, 'absenceTick existe dans background.js'); console.log(`\n❌ audit-absence-vacances : ${ok} verts, ${ko} rouges`); process.exitCode = 1; return; }
  await tick(m);
  dit(m.gestes.length === 0, 'B1 1er passage : les conversations sont notées, personne ne reçoit rien', JSON.stringify(m.gestes));
  await tick(m, 2);
  dit(m.gestes.length === 0, 'B1 rien de neuf ⇒ toujours rien (la vieille question de 81 n’est pas « arrivée pendant »)');
  { const dA = m.Fd.ctx.absenceDecision({ actif: { parti: PARTI, texte: TEXTE }, memo: { sejour: PARTI, base: true, c: { 81: 3 }, r: {} }, conv: '81', n: 3, dernierDeMoi: false, dernierAt: T }); dit(dA.geste === 'rien' && dA.raison === 'rien_de_neuf', 'B1 un message déjà compté ne reçoit rien, même écrit après le départ', JSON.stringify(dA)); }
  conv(m, 81).messages.push(msgA('Tu es là ?'));
  await tick(m, 3);
  dit(m.gestes.length === 1 && m.gestes[0].conv === '81' && m.gestes[0].texte === TEXTE && m.gestes[0].g === 'message', 'B2 l’acheteur écrit ⇒ SON texte, tel quel, une fois (3 passages)', JSON.stringify(m.gestes));
  dit(m.gestes.every((g) => g.noteAvant), 'B3 « répondu » est noté AVANT l’envoi');
  conv(m, 81).messages.push(msgA('Allô ?'));
  await tick(m, 2);
  dit(m.gestes.length === 1, 'B2 il réécrit ⇒ aucune deuxième réponse d’absence', JSON.stringify(m.gestes));
  m.Fd.lignes['harvest_' + UID + '_inbox'].payload.conversations.push({ id: 83 });
  m.Fd.lignes['harvest_' + UID + '_conv_83'] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: 83, opposite_user: { id: 999, login: 'x' }, transaction: { id: 56, item_id: 7002 }, messages: [msgA('Dispo en 42 ?')] } } };
  await tick(m, 2);
  dit(m.gestes.length === 2 && m.gestes[1].conv === '83', 'B2 une nouvelle conversation pendant l’absence ⇒ une réponse', JSON.stringify(m.gestes));
  // (27 déc., revue) Un fil lu pour la PREMIÈRE fois après la base, dont le dernier message date d'AVANT le départ : ce n'est pas « pendant l'absence ».
  for (const [id, quand, nom] of [[86, PARTI - 5 * 864e5, 'écrit avant le départ'], [87, null, 'date pas sue']]) {
    m.Fd.lignes['harvest_' + UID + '_inbox'].payload.conversations.push({ id });
    m.Fd.lignes['harvest_' + UID + '_conv_' + id] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id, opposite_user: { id: 999, login: 'x' }, transaction: { id: 57, item_id: 7003 }, messages: [msgA('Dispo ?', quand)] } } };
    await tick(m, 2); dit(m.gestes.length === 2, 'B2 fil découvert, ' + nom + ' ⇒ rien', JSON.stringify(m.gestes)); }
  // La même conversation sous son AUTRE nom (n° ⇄ uuid) : jamais une deuxième réponse.
  { const uu = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d'; Object.assign(conv(m, 83), { uuid: uu }); conv(m, 83).messages.push(msgA('Allô ?')); m.Fd.lignes['harvest_' + UID + '_inbox'].payload.conversations = [{ id: uu }];
    await tick(m, 2); dit(m.gestes.length === 2, 'B2 la boîte la nomme par son uuid ⇒ toujours une seule réponse', JSON.stringify(m.gestes)); }
  // un envoi incertain n'est jamais renvoyé
  m = monter({ 84: { msgs: [msgA('a')] } }, { rep: { ok: false, incertain: true } });
  await tick(m); conv(m, 84).messages.push(msgA('b')); await tick(m, 3);
  dit(m.gestes.length === 1, 'B3 un envoi pas sûr n’est jamais renvoyé', JSON.stringify(m.gestes));

  console.log('── B4 : quand rien ne part');
  const cas = [
    ['rentré', { sejour: sejourDe({ rentre: { at: T - 60000, cmd: {}, lbc: {} } }) }],
    ['date de retour passée', { sejour: sejourDe({ au: '2020-01-05' }) }],
    ['case « répondre » décochée', { sejour: sejourDe({ repondre: false }) }],
    ['texte vide', { sejour: sejourDe({ texteAbsence: '' }) }],
    ['pas parti', { sejour: sejourDe({ parti: null }) }],
    ['aucun séjour', { sejour: null }],
  ];
  for (const [nom, o] of cas) {
    const x = monter({ 81: { msgs: [msgA('q')] } }, o);
    await tick(x); conv(x, 81).messages.push(msgA('q2')); await tick(x, 2);
    dit(x.gestes.length === 0, 'B4 ' + nom + ' ⇒ rien', JSON.stringify(x.gestes));
  }
  { const x = monter({ 81: { msgs: [msgA('q')] } }); await tick(x); conv(x, 81).messages.push(msgA('q2'), msgMoi('je réponds moi-même')); await tick(x, 2);
    dit(x.gestes.length === 0, 'B4 le dernier message est de lui ⇒ rien'); }
  { const x = monter({ 81: { msgs: [msgA('q')], sansAuteur: true } }); await tick(x); conv(x, 81).messages.push(msgA('q2')); await tick(x, 2);
    dit(x.gestes.length === 0, 'B4 auteur pas su ⇒ rien (pas su ≠ acheteur)'); }
  { const x = monter({ 81: { msgs: [msgA('q')] } }); await tick(x); conv(x, 81).messages.push(msgA('q2')); delete x.Fd.lignes['harvest_' + UID + '_inbox']; const sg = x.c.sbGet; x.c.sbGet = async (q) => (/_inbox/.test(q) ? null : sg(q)); await tick(x, 2);
    dit(x.gestes.length === 0, 'B4 boîte illisible ⇒ rien'); }

  console.log('── B5 : l’arrêt « Tout en pause »');
  { const x = monter({ 81: { msgs: [msgA('q')] } });
    dit(await x.c.arretEstVacances(null) === true, 'B5 l’arrêt en cours est celui des vacances (même heure)');
    const a = await x.c.compterActionUn(UID, 45, 1, true, { absence: true });
    const b = await x.c.compterActionUn(UID, 45, 1, true, null);
    dit(a && a.ok === true && b && b.ok === false && b.code === 'tout-arrete', 'B5 le vrai compteur : la réponse d’absence passe, tout autre geste automatique reste arrêté', JSON.stringify({ a, b })); }
  { const x = monter({ 81: { msgs: [msgA('q')] } }, { store: { vrmToutArrete: { on: true, at: T } } });
    const a = await x.c.compterActionUn(UID, 45, 1, true, { absence: true });
    dit(await x.c.arretEstVacances(null) === false && a && a.ok === false && a.code === 'tout-arrete', 'B5 un « Tout arrêter » plus récent (carte du logo) arrête aussi la réponse d’absence', JSON.stringify(a)); }
  { const x = monter({ 81: { msgs: [msgA('q')] } }, { discretion: { tout: { on: true, at: V } } });
    const a = await x.c.compterActionUn(UID, 45, 1, true, { absence: true });
    dit(a && a.ok === false, 'B5 un « Tout arrêter » posé à part (pas les vacances) arrête aussi la réponse d’absence', JSON.stringify(a)); }

  // Leboncoin : la pause / reprise des vacances passe l'arrêt des vacances (le départ le pose), et seulement elle.
  const lbcEssai = async (o, opts) => {
    const x = monter({}, o); const c = x.c; const sg = c.sbGet;
    c.sbGet = async (q) => (/lbc_listings/.test(q) ? [{ a: { account: 'aaaaaaaa-1111', title: 'x' } }] : sg(q));
    c.ongletLbcDuCompte = async () => ({ ok: true }); c.secuRobotDit = async () => null; c.pauseLbcMsg = async () => false; c.uiLbc = async () => null;
    return c.retraitLbcAuto('1234567', 'pause', opts);
  };
  { const a = await lbcEssai({}, { vacances: true }), b = await lbcEssai({}, undefined), d = await lbcEssai({ store: { vrmToutArrete: { on: true, at: T } } }, { vacances: true });
    dit(a.code === 'pas-appris' && b.code === 'tout-arrete' && d.code === 'tout-arrete', 'B5 Leboncoin : la pause des vacances passe l’arrêt des vacances ; une autre pause, ou un arrêt plus récent, non', JSON.stringify({ a, b, d })); }

  { const x = monter({}); const c = x.c; let vu = null;
    x.Fd.lignes.vacances_lbc = { demandes: { 'aaaaaaaa-1111': { voulu: 'reprise', at: T - 1000, confirme: true } }, etats: { 'aaaaaaaa-1111': { demandeAt: T - 1000, voulu: 'reprise', pausees: ['1234567'], reprises: [], incertaines: [], refusees: [] } } };
    x.Fd.lignes.lbc_listings = { items: {} };
    c.relaisSessionOwner = async () => 'owner-banc'; c.retraitLbcAuto = async (id, q, o) => { vu = { id, q, o: o || null }; return { accepte: false, code: 'banc' }; };
    await c.vacancesLbcTickUn();
    dit(vu && vu.id === '1234567' && vu.o && vu.o.vacances === true, 'B5 Leboncoin : le passage des vacances demande la pause/reprise « des vacances »', JSON.stringify(vu)); }

  console.log('── B6 : les règles de l’app');
  const A = await import('file://' + F_APP + '?t=' + Date.now());
  dit(A.texteAbsence({ message: '  Mon texte ', defaut: 'Phrase VRM' }) === 'Mon texte' && A.texteAbsence({ message: '', defaut: 'Phrase VRM' }) === 'Phrase VRM' && A.texteAbsence({ message: '', defaut: '' }) === '', 'B6 texte : SON message, sinon la phrase de VRM, sinon rien');
  const n0 = A.normaliserSejour({});
  dit(n0.repondre === true && n0.reprendreSeul === false && n0.texteAbsence === '', 'B6 séjour : « répondre » allumé par défaut, « retour seul » éteint');
  const sj = A.normaliserSejour(sejourDe({ reprendreSeul: true, au: '2027-01-05' }));
  dit(A.repriseDue(sj, '2027-01-05') && !A.repriseDue(sj, '2027-01-04') && !A.repriseDue({ ...sj, reprendreSeul: false }, '2027-01-06') && !A.repriseDue({ ...sj, rentre: { at: 1 } }, '2027-01-06'), 'B6 retour seul : le jour choisi, sa case cochée, une fois');
  const sr = A.normaliserSejour({ ...sejourDe({ sites: { vinted: [UID], leboncoin: ['aaaaaaaa-1'], ebay: ['e1'], vestiaire: [] } }), parti: { at: PARTI, avant: { vinted: { [UID]: false } }, lbc: { 'aaaaaaaa-1': PARTI }, cmd: {} }, rentre: { at: T, cmd: {}, lbc: { 'aaaaaaaa-1': T } } });
  const r1 = A.annoncesRemises({ sejour: sr, lbcEtats: { 'aaaaaaaa-1': { demandeAt: T, voulu: 'reprise', reprises: ['1', '2', '3'] } }, ebay: { e1: { sens: 'retour', compteurs: { remis: 9 } } } });
  dit(r1.n === 12 && !r1.partiel && r1.comptesVinted === 1, 'B6 « 12 annonces remises » = 3 Leboncoin + 9 eBay, 1 compte Vinted rouvert', JSON.stringify(r1));
  const r2 = A.annoncesRemises({ sejour: sr, lbcEtats: null, ebay: { e1: { sens: 'retour', compteurs: { remis: 9 } } } });
  dit(r2.n === 9 && r2.partiel && r2.manque.length === 1, 'B6 Leboncoin pas lu ⇒ « au moins 9 », le manque nommé', JSON.stringify(r2));
  const r3 = A.annoncesRemises({ sejour: sr, lbcEtats: null, ebay: {} });
  dit(r3.n === null, 'B6 rien de lu ⇒ « — » (jamais 0)', JSON.stringify(r3));
  const L1 = [{ ok: true, items: [{ unread: true, updated_at: new Date(T).toISOString() }, { unread: true, updated_at: new Date(PARTI - 86400000).toISOString() }, { unread: false, updated_at: new Date(T).toISOString() }] }];
  dit(A.messagesEnAttente(L1, PARTI) === 1 && A.messagesEnAttente([...L1, { ok: false, items: [] }], PARTI) === null && A.messagesEnAttente([], PARTI) === 0, 'B6 messages en attente : non lus arrivés pendant ; une lecture ratée ⇒ null');

  console.log('── B8 : la relance des favoris au retour');
  { const base = A.normaliserSejour({ relancer: true, texteRelance: 'Je suis de retour !', parti: { at: PARTI }, rentre: { at: T - 60000 }, sites: { vinted: ['111', '222'] } });
    const n1 = A.normaliserSejour({});
    dit(n1.relancer === false && A.relancesAFaire({ ...base, relancer: false }, { pauseOn: false, maintenant: T }).length === 0, 'B8 éteint par défaut ; éteint ⇒ rien');
    dit(JSON.stringify(A.relancesAFaire(base, { pauseOn: false, maintenant: T })) === '["111","222"]', 'B8 rentré, pause levée ⇒ chaque compte Vinted du séjour', JSON.stringify(A.relancesAFaire(base, { pauseOn: false, maintenant: T })));
    const deja = A.normaliserSejour({ ...base, relance: { 111: { at: T, id: 'cmd1' }, 222: { at: T, raison: 'base' } } });
    dit(A.relancesAFaire(deja, { pauseOn: false, maintenant: T }).length === 0, 'B8 une fois : un compte déjà déposé (ou refusé) ne l’est jamais deux fois');
    dit(A.relancesAFaire(base, { pauseOn: true, maintenant: T }).length === 0 && A.relancesAFaire(base, { pauseOn: undefined, maintenant: T }).length === 0, 'B8 « Tout en pause » encore posé, ou pas su ⇒ rien (la file refuserait)');
    dit(A.relancesAFaire({ ...base, rentre: null }, { pauseOn: false, maintenant: T }).length === 0, 'B8 pas rentré ⇒ rien');
    dit(A.relancesAFaire(base, { pauseOn: false, maintenant: T + A.RELANCE_FENETRE_MS }).length === 0, 'B8 plus de 3 jours après le retour ⇒ rien (jamais une relance surprise)');
    dit(A.relancesAFaire({ ...base, texteRelance: '  ' }, { pauseOn: false, maintenant: T }).length === 0, 'B8 sans texte ⇒ rien'); }
  { const J = fs.readFileSync(F_JSX, 'utf8');
    const i0 = J.indexOf('relancesAFaire(sejour'), bloc = i0 > 0 ? J.slice(i0, J.indexOf('}, [P, enCours', i0)) : '';
    dit(/agirMaintenant\('vinted', u, 'favoris', 'file'\)\.ok/.test(bloc), 'B8 la porte (extension connectée à CE compte) est demandée avant le dépôt');
    dit(/distGeste: 'favoris', args: \{ texte: sejour\.texteRelance \}/.test(bloc) && !/taux|prixOffre/.test(bloc), 'B8 la file des favoris EXISTANTE (plafonds, cadence, captcha, jamais deux fois, exclusions), son texte, l’offre de SES réglages (aucun réglage réécrit)');
    dit(/_relanceEnVol\.has\(u\)/.test(bloc) && /relance: \{ \.\.\.\(sejour\.relance/.test(bloc), 'B8 noté après le dépôt, et un double rendu ne dépose pas deux fois'); }

  console.log('── B7 : rien n’est supprimé');
  const i0 = BG.indexOf('async function absenceTick('), i1 = BG.indexOf('\n}\n', i0);
  const corps = i0 > 0 ? BG.slice(i0, i1) : '';
  dit(corps && !/supprim|delete\b|'DELETE'|masquer/i.test(corps.replace(/delete pv|\/\/.*$/gm, '')), 'B7 absenceTick ne supprime ni ne masque rien');

  console.log(`\n${ko ? '❌' : '✅'} audit-absence-vacances : ${ok} verts, ${ko} rouges`);
  if (process.argv.includes('--prouve')) prouver();
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exitCode = 1; });

function prouver() {
  const M = {
    unefois: ["if (m.r && m.r[conv]) return { geste: 'rien', raison: 'deja_repondu' };", ''],
    base: ["    if (!memo.base) {\n", "    if (false) {\n"],
    neuf: ["if (!(Number(n) > base)) return { geste: 'rien', raison: 'rien_de_neuf' };", ''],
    auteur: ["if (dernierDeMoi !== false) return", "if (dernierDeMoi === true) return"],
    rentre: ["if (s.rentre && Number(s.rentre.at) >= pa) return null;", ''],
    date: ["if (Number.isFinite(fin) && maintenant > fin) return null;", ''],
    case: ["if (s.repondre === false) return null;", ''],
    memoAvant: ["    await chrome.storage.local.set({ [ABSENCE_MEMO]: tout });\n    const r = await interfaceVinted(", "    const r = await interfaceVinted("],
    arretVacances: ["    return ta === v;", "    return true;"],
    lbcVacances: ["opts && opts.vacances === true && await arretEstVacances(null)) && (await", "opts && opts.vacances === true) && (await"],
    lbcAppel: ["retraitLbcAuto(id, plan.quoi, { vacances: true })", "retraitLbcAuto(id, plan.quoi)"],
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abs-mut-'));
  let rouges = 0;
  for (const [k, [a, b]] of Object.entries(M)) {
    const t = BG.replace(a, b);
    if (t === BG) { console.log('❌ mutation ' + k + ' : motif introuvable'); continue; }
    const f = path.join(dir, k + '.js'); fs.writeFileSync(f, t);
    let code = 0; try { cp.execFileSync(process.execPath, [__filename, '--src', f], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    console.log((code ? '✅' : '❌') + ` mutation « ${k} » ⇒ ${code ? 'rouge' : 'reste vert'}`); if (code) rouges++;
  }
  const APP = fs.readFileSync(F_APP, 'utf8');
  const MA = {
    passu: ["    if (!l || l.ok !== true || !Array.isArray(l.items)) return null;", "    if (!l || l.ok !== true || !Array.isArray(l.items)) continue;"],
    aumoins: ["return { n: lus ? n : (manque.length ? null : 0),", "return { n: lus ? n : 0,"],
    defautCase: ["    repondre: s.repondre !== false,", "    repondre: s.repondre === true,"],
    relanceDefaut: ["    relancer: s.relancer === true,", "    relancer: s.relancer !== false,"],
    relanceUneFois: ["filter((u) => /^\\d{1,20}$/.test(String(u)) && !faits[u]);", "filter((u) => /^\\d{1,20}$/.test(String(u)));"],
    relancePause: ["|| pauseOn !== false) return [];", ") return [];"],
    relanceFenetre: ["if (!(maintenant - Number(s.rentre.at) < RELANCE_FENETRE_MS)) return [];", ""],
  };
  for (const [k, [a, b]] of Object.entries(MA)) {
    const t = APP.replace(a, b);
    if (t === APP) { console.log('❌ mutation app ' + k + ' : motif introuvable'); continue; }
    const f = path.join(dir, k + '.mjs'); fs.writeFileSync(f, t);
    let code = 0; try { cp.execFileSync(process.execPath, [__filename, '--app', f], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    console.log((code ? '✅' : '❌') + ` mutation app « ${k} » ⇒ ${code ? 'rouge' : 'reste vert'}`); if (code) rouges++;
  }
  const JSX = fs.readFileSync(F_JSX, 'utf8');
  const MJ = {
    jsxPorte: [".filter((u) => !_relanceEnVol.has(u) && agirMaintenant('vinted', u, 'favoris', 'file').ok)", ".filter((u) => !_relanceEnVol.has(u))"],
    jsxTaux: ["args: { texte: sejour.texteRelance }", "args: { texte: sejour.texteRelance, taux: 30 }"],
  };
  for (const [k, [a, b]] of Object.entries(MJ)) {
    const t = JSX.replace(a, b);
    if (t === JSX) { console.log('❌ mutation jsx ' + k + ' : motif introuvable'); continue; }
    const f = path.join(dir, k + '.jsx'); fs.writeFileSync(f, t);
    let code = 0; try { cp.execFileSync(process.execPath, [__filename, '--jsx', f], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    console.log((code ? '✅' : '❌') + ` mutation jsx « ${k} » ⇒ ${code ? 'rouge' : 'reste vert'}`); if (code) rouges++;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  const total = Object.keys(M).length + Object.keys(MA).length + Object.keys(MJ).length;
  console.log(`--prouve : ${rouges}/${total} mutations rouges`);
  if (rouges !== total) process.exitCode = 1;
}
