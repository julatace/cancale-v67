#!/usr/bin/env node
// audit-v18-achats-iphone — Julien, 27 déc. au soir, sur son iPhone : un colis arrivé sans photo ni nom, un manteau retiré toujours là, un retour montré deux fois et
// « aucun litige » alors qu'il en a un, deux styles pour « à valider ». On EXÉCUTE les vrais modules et le vrai background.js ; toutes les données sont inventées.
//   `AUDIT_REF=<révision git>` : les mêmes contrôles sur le code d'une autre révision (la preuve du rouge) · `--mutation` : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm'), { pathToFileURL } = require('url');
const esbuild = require('esbuild'), { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), REF = process.env.AUDIT_REF || '', TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'v18ai-'));
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
const MUT = process.env.AUDIT_MUT ? JSON.parse(process.env.AUDIT_MUT) : null;   // [fichier, avant, après]
const lu = new Map();
const lire = (f) => { if (lu.has(f)) return lu.get(f); let s = '';
  if (REF) { const r = cp.spawnSync('git', ['show', `${REF}:${f}`], { cwd: R, encoding: 'utf8', maxBuffer: 64e6 }); s = r.status === 0 ? r.stdout : ''; } else { try { s = fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { s = ''; } }
  if (MUT && MUT[0] === f) { if (!s.includes(MUT[1])) { console.log('MUTATION INTROUVABLE'); process.exit(3); } s = s.split(MUT[1]).join(MUT[2]); }
  lu.set(f, s); return s; };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 400))); };
const essai = (m, f) => { try { f(); } catch (e) { dit(false, m, String(e && e.message)); } };
const SOURCE = { name: 'source', setup(b) { b.onLoad({ filter: /[\\/](?:src|api)[\\/].*\.jsx?$/ }, (a) => ({ contents: lire(path.relative(R, a.path).replace(/\\/g, '/')), loader: 'jsx' })); } };
const charger = async (f) => { const o = path.join(TMP, f.replace(/\W+/g, '_') + '.mjs'); await esbuild.build({ entryPoints: [path.join(R, f)], bundle: true, format: 'esm', platform: 'node', outfile: o, logLevel: 'silent', plugins: [SOURCE] }); return import(pathToFileURL(o).href); };
const fonction = (src, nom) => { const i = src.search(new RegExp(`\\nfunction ${nom}\\(`)); if (i < 0) return ''; let j = src.indexOf(') {', i), p = 0; for (j = src.indexOf('{', j); j < src.length; j++) { if (src[j] === '{') p++; else if (src[j] === '}' && !--p) return src.slice(i, j + 1); } return ''; };
const J = 864e5, MIN = 60000, T0 = Date.now(), iso = (ms) => new Date(ms).toISOString();

(async () => {
  const M = {}; for (const [k, f] of Object.entries({ P: 'src/colis/lienPassages.js', L: 'src/liensColis.js', A: 'api/_lib/achat-arrive-relais.js', S: 'api/_lib/suivi-colis.js', O: 'src/achats/ongletsAchats.js', E: 'src/achats/troisEtats.js', U: 'src/achats/retoursUnis.js', V: 'src/colis/pretsVinted.js', RA: 'src/retoursAchat.js' })) M[k] = await charger(f).catch(() => ({}));

  console.log('— A. Le n° d’arrivée en France relié à l’achat, par les passages du même carton');
  const passages = (d, n, dec = 0) => Array.from({ length: n }, (_, i) => ({ at: iso(d + i * 0.8 * J + dec * MIN) })), D = T0 - 8 * J;
  essai('A', () => { const { liensParPassages: l } = M.P, un = (a, c) => l({ achats: a, colis: c });
    const a = { cle: 'u:1', suivis: ['BRTINVENTE1'], etapes: passages(D, 7) };
    dit((un([a], [{ suivi: 'XY000000001FR', evenements: passages(D, 7) }]).get('u:1') || {}).suivi === 'XY000000001FR', 'A1 sept passages à la même minute, sur six jours ⇒ relié (deux n° différents)');
    const plus = (l, ms) => [...l, { at: iso(ms) }];
    dit(!un([{ ...a, etapes: plus(passages(D, 4), D - 2 * J) }], [{ suivi: 'XY000000001FR', evenements: plus(passages(D, 4), D - 3 * J) }]).size, 'A2 quatre passages communs (deux cartons du même camion) ⇒ rien');
    dit(!un([a], [{ suivi: 'XY000000001FR', evenements: passages(D, 7, 9) }]).size, 'A3 les mêmes jours à neuf minutes près ⇒ rien');
    dit(!un([a], [{ suivi: 'XY000000001FR', evenements: passages(D, 7) }, { suivi: 'XY000000002FR', evenements: passages(D, 6) }]).size, 'A4 deux colis possibles ⇒ on ne tranche pas');
    dit(!un([a, { cle: 'u:2', suivis: ['BRTINVENTE2'], etapes: passages(D, 7) }], [{ suivi: 'XY000000001FR', evenements: passages(D, 7) }]).size, 'A5 deux achats possibles ⇒ on ne tranche pas');
    dit(!un([a, { cle: 'u:3', suivis: ['XY000000001FR'], etapes: [] }], [{ suivi: 'XY000000001FR', evenements: passages(D, 7) }]).size, 'A6 le n° est déjà celui d’un autre achat ⇒ rien'); });
  essai('A7', () => dit((M.L.suivisAchat({ transaction_id: '1', _acc: { vinted_user_id: 'u' } }, { 'u:1': { suivi: 'BRTINVENTE1', suivisP: ['XY000000001FR'] } }) || []).includes('XY000000001FR'), 'A7 le n° trouvé devient une identité de l’achat (photo, nom, prix, retrait suivent)'));

  console.log('— B. « Il a été retiré, il est encore là »');
  essai('B', () => { const w = (h, x) => ({ id: 'w' + h, suivi: 'XY9', carrier: 'chronopost', status: 'delivered', lieu: 'Tabac du Banc, 1 rue Inventée, 35000 Rennes', compte: 'banc', receivedAt: iso(T0 - J + h * 3600e3), arriveLe: iso(T0 - J + h * 3600e3), ...x });
    const t = { id: 'v1', source: 'vinted', status: 'available', lieu: 'Tabac du Banc, 1 rue Inventée, 35000 Rennes', compte: 'banc', receivedAt: iso(T0 - J), arriveLe: iso(T0 - J) }, cmd = { transaction_id: 71, status: 'Colis déposé en point relais' };
    const f = (tem, o = {}) => (M.A.apparierTemoins([{ t, cmd, temoins: tem }], { temoinActif: (x) => x.status === 'available', attendEncore: () => true, vintedFige: () => true, memeReseau: () => true, ...o })[0] || {});
    const r = f([w(-1)]); dit(r.sorte === 'probable' && r.seulPossible === true, 'B1 Vinted n’a aucun suivi de cet envoi, UN seul colis possible à ce point, fini ⇒ il sort', r.sorte);
    dit(f([w(-1)], { vintedFige: () => false }).sorte === 'aucun', 'B2 Vinted suit ce colis et le dit encore au point ⇒ il reste (règle du 11 nov.)');
    dit(f([w(-1), w(2)]).seulPossible !== true, 'B3 deux colis possibles ⇒ on ne tranche pas');
    dit(f([w(-40)]).seulPossible !== true, 'B4 arrivé à plus de 24 h de l’e-mail ⇒ ce n’est pas une preuve');
    dit(f([w(-1)], { memeReseau: () => false }).seulPossible !== true, 'B5 un autre réseau de transport ⇒ rien'); });
  essai('B6', () => { const a = [{ tx: '1', uid: 'u', achatMs: T0 - 3 * J, luMs: T0 }], o = { uid: '', lieu: '', nom: '', cle: 'k' };
    const av = M.V.pretsVinted({ achats: a, orphelins: [o] }), ap = M.V.pretsVinted({ achats: a, orphelins: [{ ...o, coche: true }] });
    dit(av.n === 0 && ap.n === 0 && ap.prets.length === 0, 'B6 « Retiré » sur un colis sans achat : aucun autre achat ne réapparaît à sa place', [av.n, ap.n, ap.prets.length]); });

  console.log('— C. « Retours et litiges » : un onglet, une carte par commande');
  const app = lire('src/App.jsx'), X = {}; essai('C0', () => { const ctx = vm.createContext({ C: {}, tr: (k) => k, isAtRelayStatus: (s) => /point relais/i.test(s), etatColisNonRetire: () => null, etatColisVerifie: () => ({}), ACHAT_A_RENVOYER: /retour initi/i, Date, Number, String, Math }, {});
    vm.runInContext(['tusDe', 'phaseAchat', 'etapeAchat'].map((n) => fonction(app, n) || (new RegExp(`\\nconst ${n} = [^\\n]*`).exec(app) || [''])[0]).join('\n') + ';globalThis.__e = etapeAchat;', ctx); X.e = ctx.__e; });
  const tuile = (cle, status, tus = 'waiting') => { const etape = X.e({ status, transaction_user_status: tus }, null, {}); return { cle, site: 'vinted', titre: 'Veste banc', photo: 'https://exemple.test/p.jpg', prix: '20,00 €', t: T0 - 5 * J, cat: 'encours', ligne: { statut: etape.step === 4 ? 'arrive' : 'encours', etape, o: { transaction_id: cle, conversation_id: 'c' + cle, status } } }; };
  essai('C1', () => { const S = 'Transaction suspendue - en attente de vérification.', P = M.E.troisCases({ tuiles: [tuile('1', 'Retour initié', 'needs_action'), tuile('2', S), tuile('3', 'Colis en transit')] }), o = M.O.partagerOnglets(P);
    dit(o.n.retours === 2, 'C1 « Retour initié » et « Transaction suspendue » lus dans la liste des commandes ⇒ comptés, jamais 0', o.n);
    dit(!M.O.ONGLETS_ACHATS.includes('litiges') && M.O.ongletConnu('litiges') === 'retours', 'C2 un seul onglet ; un ancien lien « litiges » y mène', M.O.ONGLETS_ACHATS);
    const l = M.U.retoursUnis({ tuiles: P.retours }); dit(l.length === 2 && l.every((e) => e.titre && e.photo) && l.map((e) => e.etape).sort().join() === 'retour,suspendue', 'C3 chacun sa carte, avec photo et étape (suspendue : aucun geste demandé)', l.map((e) => e.etape));
    const p2 = M.O.partagerOnglets(M.E.troisCases({ tuiles: [tuile('2', 'Commande finalisée', 'completed')] })); dit(p2.n.retours === 0 && p2.n.termines === 1, 'C4 son statut change ⇒ elle en sort seule', p2.n);
    const bord = { cle: 'r:1', tx: '1', conv: '', titre: 'Veste banc', etape: 'a-deposer', pdf: true, limiteIso: iso(T0 + 4 * J) }, avis = { cle: 'd:email9', conv: 'C1', avis: { id: 'email9' }, etape: 'a-deposer', limiteIso: iso(T0 + 4 * J) };
    const fiche = { cle: 'f', cas: 'retour', identite: { sorte: 'conversation', valeur: 'c1' }, carte: {} }, u = M.U.retoursUnis({ tuiles: P.retours.filter((t) => t.cle === '1'), cartes: [bord, avis], fiches: [fiche] });
    dit(u.length === 1 && u[0].etape === 'a-deposer' && !!u[0].carte && u[0].photo, 'C5 achat, bordereau, avis et litige de la MÊME commande (n° de transaction, conversation) ⇒ UNE carte, sa photo', u.map((e) => [e.cle, e.etape]));
    dit(M.U.retoursUnis({ cartes: [bord, { ...avis, conv: 'c777' }] }).length === 2, 'C6 même titre, même date limite, autre conversation ⇒ deux cartes : jamais par ressemblance');
    const f = (t) => M.U.attendVendeur(t.map((title) => ({ entity: { title } })));
    dit(f(['Commande suspendue ; en attente de la réponse du vendeur']) === true && f(['Commande suspendue ; en attente de la réponse du vendeur', 'Retour accepté']) === false && M.U.attendVendeur(null) === null, 'C7 « En attente du vendeur » : le DERNIER message du fil le dit ; fil pas lu ⇒ pas su'); });
  essai('C8', () => { const o = { status: 'Commande finalisée', transaction_user_status: 'completed', transaction_id: 555 }, r = iso(T0 - 5 * J);
    dit(M.S.retourClos(o, r, T0) === true && M.S.retourClos(o, r, T0 - 6 * J) === false && M.S.retourClos({ ...o, status: 'Retour initié', transaction_user_status: 'needs_action' }, r, T0) === false, 'C8 commande finalisée, lue APRÈS l’avis de retour ⇒ plus « à renvoyer » ; lue avant ⇒ rien ne change');
    const b = [{ transaction: '555', sens: 'achat', receivedAt: r }], s = (x) => M.S.txAchatsEnRetour(b, { achats: [{ ...o, status: 'Colis déposé', transaction_user_status: 'waiting' }], ...x });
    dit(s({}).has('555') && !s({ regles: { 'r:555': r } }).has('555'), 'C9 « Réglé » le sort aussi des retours comptés'); });
  essai('C10', () => { const t = tuile('8', 'Colis déposé en point relais', 'needs_action'); t.cat = 'confirmer'; t.ligne.statut = 'retirer'; const de = (j) => M.O.partagerOnglets({ cours: [{ ...t, ligne: { ...t.ligne, retrait: { ms: T0 - j * J, source: 'clic' } } }] }).n;
    dit(de(2).confirmer === 1 && de(40).confirmer === 0 && de(40).probables === 1, 'C10 retiré il y a 40 jours, compte plus relu ⇒ plus « À valider » : « Sûrement finalisés · à relire » (30 déc. : plus d’onglet « Retirés »)', [de(2), de(40)]); });

  console.log('— D. L’écran');
  const V3 = lire('src/natif/ecrans/AchatsV3.jsx'), CO = lire('src/ecrans/Comptabilite.jsx'), sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  dit(CO.length > 1e5 && !/AchatsAVerifier/.test(sans(CO)) && !/AchatsAVerifier/.test(sans(V3)), 'D1 « À vérifier avant la date limite » : le bloc du haut a disparu (un seul style, la liste)');
  dit(/Signaler|signaler/.test(sans(lire('src/natif/ArriveAFiche.jsx'))) && /limiteSignaler/.test(sans(V3)), 'D2 « Signaler un problème » reste dans la fiche ; la date limite est sur la carte');
  dit(/RetoursUnis/.test(sans(V3)) && /onRemettre/.test(sans(V3)), 'D3 un seul dessin des retours ; un « Retiré » par erreur se remet à retirer');

  console.log('— E. L’extension : le n° de suivi de chaque achat');
  const bg = path.join(TMP, 'background.js'); fs.writeFileSync(bg, lire('vinted-sync-extension/background.js'));
  { const H = (h) => iso(T0 - h * 3600e3), TX = ['32000000001', '32000000002', '32000000003'], lignes = { harvest_111_orders_purchased: { type: 'orders_purchased', payload: { my_orders: TX.map((t, i) => ({ transaction_id: Number(t), title: 'Achat banc', status: 'Colis déposé en point relais', transaction_user_status: 'needs_action', date: H(100 - i) })) } } };
    const f = faireFond({ src: bg, lignes, connecte: '111', vinted: (q) => { const m = /\/transactions\/(\d+)(\/shipment\/journey_summary)?$/.exec(q.chemin); if (!m) return { status: 200, body: { user: { id: 111 } } };
      if (!m[2]) return { status: 200, body: { transaction: { id: Number(m[1]), shipment: { id: 7, status: 'x' } } } };
      if (m[1] === TX[0]) return { status: 200, body: { journey_summary: { details: [], carriers: [], current_carrier: null, estimated_detail: null } } };   // ce que Vinted rend d'un envoi qu'il ne suit pas
      return { status: 200, body: { journey_summary: { details: [{ title: 'Colis en transit', status: 'in_transit', date: H(20) }], carriers: [{ code: 'BANC', tracking_code: 'BANC' + m[1], is_current: true }] } } }; } });
    await f.ctx.capterSuivisAchats('111').catch((e) => dit(false, 'E0', String(e)));
    const n = (t) => (lignes[`harvest_111_suivi_${t}`] || {}).suivi;
    dit(n(TX[1]) === 'BANC' + TX[1] && n(TX[2]) === 'BANC' + TX[2], 'E1 un achat dont Vinted ne montre aucun suivi n’arrête plus la lecture des autres (avant : 24 h de silence)', Object.keys(lignes));
    dit(f.j.vinted.every((v) => v.methode === 'GET') && ((f.store.vrmSuiviLus || {})['111'] || []).length <= 40, 'E2 lecture seule, dans le plafond inchangé');
    const C = f.ctx; dit(C.caseDAchat('litige') === 'retours' && C.caseDAchat('retour') === 'retours' && C.etatAchatCarte({ status: 'Transaction suspendue - en attente de vérification.', transaction_user_status: 'waiting' }) === 'litige', 'E3 le panneau range retour, litige et suspendue dans la même case');
    const b = lire('vinted-sync-extension/vrm-badge.js'); dit(/'termines', 'retours', 'annules'\]\.map\(tab\)/.test(b) && !/'retours', 'litiges', 'annules', 'termines'/.test(b), 'E4 le panneau n’a plus qu’un onglet « Retours et litiges »'); }
  { const lignes = { harvest_111_orders_purchased: { payload: { my_orders: ['32000000001', '32000000002'].map((t) => ({ transaction_id: Number(t), title: 'Achat banc', status: 'Colis en transit', transaction_user_status: 'waiting', date: iso(T0 - 5 * J) })) } } };
    const f = faireFond({ src: bg, lignes, connecte: '111', vinted: (q) => (/journey_summary$/.test(q.chemin) ? { status: 200, body: { tout_neuf: [{ zz: 1 }] } } : { status: 200, body: { user: { id: 111 } } }) });
    await f.ctx.capterSuivisAchats('111').catch(() => {}); dit(f.j.vinted.filter((v) => /journey_summary/.test(v.chemin)).length === 1, 'E5 une forme vraiment inconnue s’arrête toujours à une lecture (garde-fou gardé)', f.j.vinted.map((v) => v.chemin)); }

  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ Achats sur l’iPhone : tout est vert');
  if (process.argv.includes('--mutation') && !ko && !MUT) { let mal = 0;
    for (const [n, ...m] of [
      ['4 passages suffisent', 'src/colis/lienPassages.js', 'PASSAGES_MIN = 5', 'PASSAGES_MIN = 3'],
      ['ambiguïté acceptée', 'src/colis/lienPassages.js', 'q.n * 2 > p.n', 'false'],
      ['n° d’un autre achat', 'src/colis/lienPassages.js', '&& !duColis.has(c.suivi)).map', ').map'],
      ['n° trouvé oublié', 'src/liensColis.js', 't.suivisP', 't.rien'],
      ['deux témoins acceptés', 'api/_lib/achat-arrive-relais.js', 'ws.length !== 1 ||', '!ws.length ||'],
      ['réseau ignoré', 'api/_lib/achat-arrive-relais.js', '|| !memeReseau(ws[0], x.cmd)', ''],
      ['colis coché libère sa place', 'src/colis/pretsVinted.js', 'if (prets[i].coche)', 'if (false)'],
      ['suspendue = payée', 'src/App.jsx', '/suspend|on hold/i.test(s)', 'false'],
      ['conversation ignorée', 'src/achats/retoursUnis.js', "conv(c.conv) && 'conv:' + conv(c.conv)", 'false'],
      ['retour jamais clos', 'api/_lib/suivi-colis.js', 'luMs > r;', 'false;'],
      ['ancien lien perdu', 'src/achats/ongletsAchats.js', "cle === 'litiges' ? 'retours'", "cle === 'zz' ? 'retours'"],
      ['retiré ancien à valider', 'src/achats/ongletsAchats.js', 'retireAuPoint.filter(vieuxRetrait)', '[]'],
      ['suivi vide = inconnu', 'vinted-sync-extension/background.js', '!estErreurVinted(rep.json) && suiviVideConnu(forme)', 'false'],
      ['tout est « vide »', 'vinted-sync-extension/background.js', '!estErreurVinted(rep.json) && suiviVideConnu(forme)', 'true'],
      ['litige à part', 'vinted-sync-extension/background.js', "if (etat === 'litige' || etat === 'retour') return 'retours';", "if (etat === 'retour') return 'retours';"],
    ]) { const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_MUT: JSON.stringify(m) }, encoding: 'utf8' }), rouge = x.status === 1 && /❌/.test(x.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » ⇒ ${rouge ? 'rouge' : x.status === 3 ? 'INTROUVABLE' : 'VERT'}`); }
    process.exit(mal ? 1 : 0); }
  process.exit(ko ? 1 : 0);
})();
