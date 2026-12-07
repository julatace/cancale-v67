// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU LOT « PARCOURS-RECHERCHE » (29 nov.) — il EXÉCUTE les règles, sur des
//  données INVENTÉES (le dépôt est public). Lecture seule.
//
//  P · le parcours d'une paire (src/paireHistoire/ligneDeTemps.js, src/histoireArticle.js) :
//      P1 50 paires IDENTIQUES : un geste du journal de l'extension ne va qu'à la paire de SON
//         identifiant d'annonce (jamais par titre) ; P2 une baisse du journal : datée, avant → après,
//         « automatique » dit ; P3 journal pas lu ⇒ nommé, jamais « rien » ; P4 le DÉPÔT prouvé par le
//         transporteur (n° de SON bordereau) — une étiquette seule n'est pas un dépôt, une seule ligne
//         « Colis déposé » ; P5 le journal des republications par identifiant ; P6 Leboncoin daté par
//         SA date lue, sinon « date inconnue ».
//  R · la recherche par code (src/rechercheUnique.js) : R1 un SKU à l'égalité seulement ; R2 un code
//      collé qui désigne UN objet ⇒ cet objet ; deux ⇒ la liste ; un titre qui contient le code ne
//      compte pas ; R3 50 ventes au même titre : la transaction collée ouvre CETTE vente ; R4 des mots
//      ne sont pas une identité ; R5 « VRM-230 » n'est pas le N°230 (remise à zéro du 11 oct.).
//  T · retours et litiges par compte (src/retoursParCompte.js) : T1 la période ; T2 un retour qui est
//      aussi un litige = un cas ; T3 les litiges d'ACHAT n'entrent pas ; T4 le compte de la COMMANDE ;
//      T5 trois états ; T6 « au moins » toujours dit pour les litiges.
//  B · les branchements (la loupe, la fiche, Ventes, Statistiques) et les cinq langues.
//
//  `--src <dossier>` : les règles d'un autre arbre (le code d'avant : il doit rougir).
//  `--prouve` : chaque MUTATION (une règle réaffaiblie) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iS = process.argv.indexOf('--src');
const RACINE = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, nom, det) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${nom}${c || det === undefined ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400)}`); };
const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

const MUTATIONS = [
  ['src/paireHistoire/ligneDeTemps.js', "const id = idsM.has(b) ? b : idsM.has(a) ? a : '';", "const id = b || a;", 'P1 : un geste d’une AUTRE annonce dans l’histoire'],
  ['src/paireHistoire/ligneDeTemps.js', "if (x.gestes === null && idsM.size) pasSu.push('gestes');", "if (x.gestes === null && idsM.size) {}", 'P3 : le journal pas lu n’est plus nommé'],
  ['src/paireHistoire/ligneDeTemps.js', "if (COLIS[e.cle] && !(depotProuve && e.cle === 'depose'))", "if (COLIS[e.cle])", 'P4 : deux « Colis déposé »'],
  ['src/histoireArticle.js', "(t.status === 'transit' && t.depot !== true)", "(false)", 'P4 : une étiquette prise pour un dépôt'],
  ['src/paireHistoire/ligneDeTemps.js', "if (!idsM.has(str(nid)) || dejaR.has(str(nid))", "if (dejaR.has(str(nid))", 'P5 : la republication d’une autre annonce'],
  ['src/rechercheUnique.js', "e.skus.includes(skuQ)", "e.skus.some((x) => x.startsWith(skuQ))", 'R1 : « VRM-12 » trouve « VRM-128 »'],
  ['src/rechercheUnique.js', "  const objets = new Set(ex.map((r) => r.e && r.e.cle));\n  if (objets.size !== 1) return null;", "", 'R2 : deux objets, un seul ouvert'],
  ['src/rechercheUnique.js', "  if (!/\\d/.test(alnum(q))) return false;\n", "", 'R4 : des mots pris pour une identité'],
  ['src/rechercheUnique.js', "return /^VRM[A-Z]?\\d{1,7}$/.test(a) && /^\\s*vrm/i.test(str(v)) ? a : '';", "return '';", 'R1/R5 : le SKU n’est plus une identité'],
  ['src/retoursParCompte.js', "    if (t < de || t >= a) continue;\n", "", 'T1 : la période ignorée'],
  ['src/retoursParCompte.js', "    if (!l || l.sens !== 'vente') continue;", "    if (!l) continue;", 'T3 : un litige d’achat compté au vendeur'],
  ['src/retoursParCompte.js', "    const cle = 'v:' + tx; if (vus.has(cle)) continue; vus.add(cle);", "    const cle = 'v:' + tx + ':l'; vus.add(cle);", 'T2 : un retour-litige compté deux fois'],
  ['src/retoursParCompte.js', "if (t == null) { sansDate++; continue; }", "if (t == null) { continue; }", 'T1 : un cas sans date tu'],
];
function prouver() {
  let rouges = 0;
  for (const [f, a, b, quoi] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-mut-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
    try { fs.symlinkSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json')); } catch (_) {}
    const p = path.join(tmp, f);
    const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation introuvable (${f}) : ${quoi}`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
    if (rouge) rouges++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const tous = rouges === MUTATIONS.length;
  console.log(`\n${tous ? '✅ --prouve : les ' + MUTATIONS.length + ' mutations rougissent' : '❌ --prouve : une mutation ne rougit pas'}`);
  process.exit(tous ? 0 : 1);
}
if (PROUVE) prouver();

(async () => {
  let L, H, U, RC;
  try {
    [L, H, U, RC] = await Promise.all(['src/paireHistoire/ligneDeTemps.js', 'src/histoireArticle.js', 'src/rechercheUnique.js', 'src/retoursParCompte.js'].map(imp));
    if (typeof U.ouvertureDirecte !== 'function' || typeof RC.retoursParCompte !== 'function') throw new Error('règles du lot absentes');
  } catch (e) { dit(false, 'C0 · les règles du lot existent', e.message); console.log(`\n❌ audit-parcours-recherche : ${ko} rouge(s)`); process.exit(1); }
  const J = 86400e3, T0 = Date.parse('2026-10-01T10:00:00Z');
  const iso = (j) => new Date(T0 + j * J).toISOString();
  const TITRE = 'Nike Dunk Low Panda 42';

  // ════════ P · LE PARCOURS ══════════════════════════════════════════════════
  // 50 paires identiques : une histoire minimale par paire (son annonce), le MÊME journal pour toutes.
  const N = 50, item = (k) => String(9100000 + k);
  const journal = [];
  for (let k = 1; k <= N; k++) journal.push({ t: T0 + k * J, s: 'favori', a: undefined });   // un message sans annonce : à personne
  journal.push({ t: T0 + 10 * J, s: 'baisse_prix', a: item(7), de: 90, vers: 80, auto: true });
  journal.push({ t: T0 + 12 * J, s: 'republiee', a: item(7), b: '9199999' });
  journal.push({ t: T0 + 11 * J, s: 'baisse_prix', a: item(8), de: 95, vers: 85 });
  journal.push({ t: T0 + 13 * J, s: 'masquee', a: item(9) });
  const hMin = (k) => ({ num: String(k), etapes: [{ cle: 'annonces', etat: 'fait', titre: 'Mises en ligne', evenements: [{ at: iso(k), texte: 'Vue en ligne sur Vinted', preuve: `annonce ${item(k)}`, cle: 'en-ligne' }] }] });
  const lt = (k, extra = {}) => L.ligneDeTemps(hMin(k), { ids: [item(k)], gestes: journal, ...extra });
  let mel = 0;
  for (let k = 1; k <= N; k++) { const r = lt(k); for (const e of r.evenements.concat(r.sansDate)) if (e.id && e.id !== item(k)) mel++; }
  dit(mel === 0, 'P1 50 paires identiques : aucun geste d’une autre annonce dans une histoire', mel);
  const r7 = lt(7);
  const b7 = r7.evenements.find((e) => e.quoi === 'baisse');
  dit(!!b7 && b7.avant === 90 && b7.montant === 80 && b7.auto === true && b7.at === iso(10), 'P2 la baisse du journal : datée, 90 → 80, automatique', b7);
  dit(r7.evenements.some((e) => e.quoi === 'republiee' && e.id === item(7)), 'P2b la republication notée par l’extension (ancienne annonce de CE N°)');
  dit(!lt(1).evenements.some((e) => e.quoi === 'baisse' || e.quoi === 'republiee' || e.quoi === 'masqueeExt'), 'P1b la paire N°1 (même titre) n’hérite d’aucun geste');
  dit(lt(9).evenements.some((e) => e.quoi === 'masqueeExt'), 'P2c « masquée par l’extension » sur SA paire');
  const pasLu = L.ligneDeTemps(hMin(3), { ids: [item(3)], gestes: null });
  dit(pasLu.pasSu.includes('gestes') && !pasLu.evenements.some((e) => e.preuve === 'journal'), 'P3 journal pas lu ⇒ nommé « pas lu », rien d’inventé', pasLu.pasSu);
  // P4 — la vraie chaîne histoireArticle : colis de la vente par SA transaction, dépôt par SON n° de suivi.
  const rn = { etat: 'trouve', cle: '7', annonces: [{ id: item(7), etat: 'plus-en-ligne', title: TITRE }],
    ventes: { vinted: [{ _tx: '7007', _item: item(7), _uid: '1', title: TITRE, date: iso(20), price: { amount: '80', currency_code: 'EUR' }, status: 'Commande finalisée', transaction_id: '7007' }], lbc: [], ebay: [] },
    bordereaux: [{ tx: '7007', etat: 'poste' }], annoncesEbay: [], manques: [], stock: null };
  const o = { etapeVente: () => ({ label: 'Livrée', step: 4 }), venteAnnulee: () => false };
  const colis = (suivis, depose = null) => ({ '7007': { bord: { at: iso(20), suivi: 'XW300000007FR' }, depose, suivis } });
  const cv = H.colisDesVentes({ txs: ['7007'], bords: [{ tx: '7007', suivi: 'XW300000007FR', at: iso(20) }], shipDone: {},
    track: [{ suivi: 'XW 300 000 007 FR', status: 'transit', at: iso(21), sujet: 'Ton bordereau d’envoi est prêt' }, { suivi: 'XW300000007FR', status: 'transit', at: iso(22), sujet: 'Ton colis est entre de bonnes mains' }, { suivi: 'AUTRE999999', status: 'transit', at: iso(19), sujet: 'Ton colis est entre de bonnes mains' }] });
  const tr7 = (cv['7007'].suivis || []).filter((x) => x.status === 'transit');
  dit(tr7.length === 2 && tr7.filter((x) => x.depot).length === 1, 'P4 colisDesVentes : l’e-mail d’étiquette n’est pas un dépôt, celui de dépôt l’est ; un autre n° n’entre pas', tr7);
  const hist = (cvx) => H.histoireArticle(rn, { fiches: { [item(7)]: { numero: '7', title: TITRE } }, colisVente: cvx, stats: {}, versements: {} }, o);
  const ltD = L.ligneDeTemps(hist(cv), { ids: [item(7)] });
  const parties = ltD.evenements.concat(ltD.sansDate).filter((e) => e.quoi === 'partie');
  dit(parties.length === 1 && parties[0].transporteur === true && parties[0].at === iso(22), 'P4b « Colis déposé » daté par le transporteur (le 1er e-mail de dépôt du MÊME n°)', parties);
  const ltC = L.ligneDeTemps(hist(colis([{ status: 'transit', at: iso(22), depot: true }], T0 + 21 * J)), { ids: [item(7)] });
  dit(ltC.evenements.concat(ltC.sansDate).filter((e) => e.quoi === 'partie').length === 1, 'P4c son ancien clic « Colis fait » ET le transporteur : une seule ligne');
  const ltE = L.ligneDeTemps(hist(colis([{ status: 'transit', at: iso(21), depot: false }])), { ids: [item(7)] });
  const pE = ltE.evenements.concat(ltE.sansDate).filter((e) => e.quoi === 'partie');
  dit(pE.length === 1 && pE[0].at == null, 'P4d étiquette seule : dépôt « date inconnue » (prouvé par la vente livrée), jamais daté par l’étiquette', pE);
  // P5 — le journal des republications.
  const lr = L.ligneDeTemps(hMin(5), { ids: [item(5)], repubs: { [item(5)]: { anc: '9000001', at: T0 + 30 * J }, [item(6)]: { anc: '9000002', at: T0 + 31 * J } } });
  const rep = lr.evenements.filter((e) => e.quoi === 'republiee');
  dit(rep.length === 1 && rep[0].id === item(5) && rep[0].at === iso(30), 'P5 la republication du journal : celle de SON annonce seulement, datée', rep);
  // P6 — Leboncoin daté par SA date lue.
  const hL = H.histoireArticle({ ...rn, ventes: { vinted: [], lbc: [], ebay: [] }, bordereaux: [] }, { fiches: {}, stats: {}, versements: {}, autresEnLigne: [{ site: 'leboncoin', id: '2700', prix: 70, at: iso(3) }, { site: 'vestiaire', id: 'v1', prix: 90 }] }, o);
  const lL = L.ligneDeTemps(hL, { ids: [] });
  const pubL = lL.evenements.find((e) => e.quoi === 'publiee' && e.site === 'Leboncoin');
  const pubV = lL.sansDate.find((e) => e.quoi === 'publiee' && /Vestiaire/.test(e.site));
  dit(!!pubL && pubL.at === iso(3) && !!pubV, 'P6 Leboncoin daté par SA date lue ; Vestiaire sans date ⇒ « date inconnue »', { pubL, pubV });

  // ════════ R · LA RECHERCHE PAR CODE ════════════════════════════════════════
  const ventes = []; for (let k = 1; k <= N; k++) ventes.push({ transaction_id: String(1230000000 + k), title: TITRE, date: iso(k), price: { amount: '80' } });
  const idx = U.indexRecherche({ ventes, achats: [], fiches: { [item(230)]: { numero: '230', title: TITRE } },
    autres: [{ site: 'ebay', id: '12-34567-89012', ref: '12-34567-89012', titre: TITRE, numero: '128', skus: ['VRM-128'] }],
    annoncesEbay: [{ itemId: '2999', sku: 'VRM-12', titre: TITRE, numero: '' }],
    colis: [{ id: 'c1', suivi: 'XW300000007FR', code: 'K7Q2', sens: 'entrant', art: TITRE }, { id: 'c2', suivi: 'JJ111111111FR', code: '5566', sens: 'entrant', art: `${TITRE} XW300000008FR` }, { id: 'c3', suivi: 'JJ222222222FR', code: '5566', sens: 'entrant', art: TITRE },
      { id: 'c4', suivi: 'LL333333333FR', code: '7788', sens: 'sortant', art: TITRE }, { id: 'c5', suivi: 'LL444444444FR', code: '7788', sens: 'sortant', art: TITRE }] });
  const cherche = (q, numero = null) => { const t = U.chercherPartout(idx, q, { exactesEnTete: true, numero }); return { t, d: U.ouvertureDirecte(t, q, { numero }), rien: U.identiteSansReponse(t, q, { numero }) }; };
  const s12 = cherche('VRM-12'), s1 = cherche('vrm-1');
  dit(s12.d && s12.d.e.cle === 'annonce:ebay:2999' && s12.t.exactes.length === 1, 'R1 « VRM-12 » : SON annonce eBay, pas « VRM-128 »', s12.t.exactes.map((r) => r.e.cle));
  dit(!s1.d && s1.rien, 'R1b « VRM-1 » ne désigne rien (aucun morceau de SKU)');
  const s128 = cherche('VRM 128');
  dit(s128.d && s128.d.e.cle === 'vente:ebay:12-34567-89012' && s128.d.e.numero === '128', 'R1c « VRM 128 » : SA commande eBay, son N° donné par la règle d’identité');
  const sc = cherche('xw 300 000 007 fr');
  dit(sc.d && sc.d.e.cle === 'colis:XW300000007FR', 'R2 un suivi recopié par blocs ⇒ SON colis');
  const s8 = cherche('XW300000008FR');
  dit(!s8.d && s8.rien, 'R2b un n° écrit dans un TITRE ne désigne rien (proposé seulement, jamais ouvert)', { d: s8.d && s8.d.e.cle, ex: s8.t.exactes.length });
  const sd = cherche('5566');
  dit(!sd.d && sd.t.exactes.length === 2, 'R2c un code porté par DEUX colis ⇒ la liste, aucun ouvert', sd.t.exactes.map((r) => r.e.cle));
  const sm = cherche('7788');
  dit(!sm.d && sm.t.exactes.length === 2, 'R2d deux colis partis au même code mènent au même écran : la liste quand même (deux objets)', sm.t.exactes.map((r) => r.e.cle));
  const st = cherche(String(1230000000 + 37));
  dit(st.d && st.d.e.tx === String(1230000000 + 37), 'R3 50 ventes au même titre : la transaction collée ouvre CETTE vente', st.d && st.d.e.tx);
  dit(!U.estRequeteIdentite('nike dunk') && !U.estRequeteIdentite('52,00 €') && !U.estRequeteIdentite('dunk'), 'R4 des mots, un montant : pas une identité');
  const s230 = cherche('VRM-230');
  dit(!s230.d && s230.rien, 'R5 « VRM-230 » n’ouvre pas la fiche N°230 (un SKU d’avant la remise à zéro désigne l’ANCIENNE paire)', s230.t.exactes.map((r) => r.e.cle));

  // ════════ T · RETOURS ET LITIGES PAR COMPTE ════════════════════════════════
  const accA = { vinted_user_id: 11, login: 'compte_a' }, accB = { vinted_user_id: 22, login: 'compte_b' };
  const vte = (tx, acc, j) => ({ transaction_id: tx, title: TITRE, date: iso(j), _acc: acc, conversation_id: 'c' + tx });
  const retours = { etat: 'lu', manques: [], lignes: [
    { plateforme: 'vinted', tx: '501', vente: vte('501', accA, 5), compte: accA, num: '12', etape: 'initie', retourLe: iso(6) },
    { plateforme: 'vinted', tx: '502', vente: vte('502', accB, 7), compte: accB, num: '13', etape: 'en-route', retourLe: null },
    { plateforme: 'vinted', tx: '503', vente: vte('503', accA, 80), compte: accA, num: '14', etape: 'initie', retourLe: iso(80) },
    { plateforme: 'vinted', tx: '504', vente: { transaction_id: '504', title: TITRE, _acc: accB }, compte: accB, num: '', etape: 'initie', retourLe: null },
  ], remises: [{ plateforme: 'vinted', tx: '505', vente: vte('505', accB, 9), compte: accB, num: '15', etape: 'rembourse', retourLe: iso(10) }] };
  const litiges = { etat: 'lu', manques: ['tes e-mails Vinted'], lignes: [
    { cle: 'v:501', plateforme: 'vinted', sens: 'vente', genre: 'retour', tx: '501', compte: accA, raison: 'taille trop petite', recuLe: iso(6) },
    { cle: 'v:601', plateforme: 'vinted', sens: 'vente', genre: 'probleme', tx: '601', compte: accA, raison: '', recuLe: iso(8), commande: vte('601', accA, 4) },
    { cle: 'v:602', plateforme: 'vinted', sens: 'achat', genre: 'probleme', tx: '602', compte: accA, recuLe: iso(8) },
    { cle: 'v:603', plateforme: 'vinted', sens: 'vente', genre: 'annulation', tx: '603', compte: accB, raison: 'je me suis trompé', recuLe: iso(9) },
  ] };
  const compteDe = (l) => (l.compte && l.compte.vinted_user_id ? { cle: 'vinted:' + l.compte.vinted_user_id, nom: l.compte.login } : null);
  const pub = RC.publicationRetours({ retours, litiges, compteDe });
  const R = RC.retoursParCompte(pub, { de: T0, a: T0 + 30 * J });
  const A = R && R.comptes.find((c) => c.cle === 'vinted:11'), B = R && R.comptes.find((c) => c.cle === 'vinted:22');
  dit(!!A && A.retours === 1 && A.litiges === 1 && !!B && B.retours === 2 && B.litiges === 1, 'T1 par compte et par période (le retour du 80e jour hors période)', R && R.comptes.map((c) => [c.cle, c.retours, c.litiges]));
  dit(R && R.sansDate === 1, 'T1b un cas sans date lisible : compté à part, dans aucune période', R && R.sansDate);
  dit(!!A && A.cas.filter((x) => x.cle === 'v:501').length === 1 && A.raisons.some((r) => r.texte === 'taille trop petite'), 'T2 un retour qui est aussi un litige : UN cas, la raison lue à côté', A && A.cas);
  dit(!pub.L.some((x) => x.tx === '602'), 'T3 un litige d’ACHAT n’est pas compté au compte vendeur');
  dit(!!B && B.cas.some((x) => x.cle === 'v:603') && !!A && !A.cas.some((x) => x.cle === 'v:603'), 'T4 le compte de la COMMANDE (même titre partout) ; jamais donné à un autre');
  dit(RC.retoursParCompte(undefined) === undefined && RC.retoursParCompte(null) === null && RC.publicationRetours({ retours: { etat: 'passu', lignes: [], remises: [], manques: ['tes ventes Vinted'] }, litiges: { etat: 'passu', lignes: [], manques: [] } }).etat === 'passu', 'T5 trois états : lecture · pas su · lu');
  dit(R && R.litigesAuMoins === true && R.auMoins === true && R.manques.includes('tes e-mails Vinted'), 'T6 « au moins » dit, la source pas lue nommée');
  dit(!!A && A.cas.every((x) => /^https:\/\/www\.vinted\.fr\//.test(x.lien)), 'T7 chaque cas a SON lien sur le site', A && A.cas.map((x) => x.lien));

  // ════════ B · LES BRANCHEMENTS ═════════════════════════════════════════════
  const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
  // (2 déc., budget-demarrage) App.jsx recollé : la loupe vit dans src/ecrans/PanneauRecherche.jsx, chargée à la demande
  const app = require('./_source-app.cjs').sourceApp(RACINE), compta = lire('src/ecrans/Comptabilite.jsx'), branche = lire('src/aujourdhui/StatsBranche.jsx'), pil = lire('src/natif/ecrans/StatsPilotage.jsx');
  dit(/ouvertureDirecte\(trouve, qBrut/.test(app) && /onPaste=\{/.test(app) && /collerOuvrir\.current/.test(app), 'B1 la loupe : le code COLLÉ ouvre son objet (jamais en tapant)');
  dit(/annoncesEbay: annoncesEbayGs/.test(app) && /numEbayLu\(a && a\.sku/.test(app), 'B2 les annonces eBay indexées par SKU, N° par la règle d’identité');
  dit(/gestes: ex \? ex\.gestes : undefined, repubs: ex \? ex\.repubs : undefined/.test(app) && /id=like\.journal_vrm_\*&select=id,e:data->e/.test(app), 'B3 la fiche lit le journal en projection (jamais select=data) et le passe à la ligne de temps');
  dit(/publicationRetours\(\{ retours: retoursSuivis, litiges: litigesSuivis/.test(compta), 'B4 Ventes publie SON groupe « Retours et litiges » (source unique)');
  dit(/retoursParCompte\(pubRet/.test(branche) && /<StatsRetours R=\{retours\}/.test(pil), 'B5 Statistiques compte la publication, à côté de « quel compte vend le mieux »');
  const cles = ['rech.code.aucun', 'lt.quoi.messageFavoris', 'lt.quoi.masqueeExt', 'lt.src.journal', 'lt.src.transporteur', 'lt.pasSu.gestes', 'prr.titre', 'prr.auMoins', 'prr.litige.annulation'];
  const manque = [];
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${lg}/parcoursRecherche.js`); for (const c of cles) if (!t.includes(`"${c}"`)) manque.push(lg + ':' + c); }
  dit(!manque.length, 'B6 les textes neufs dans les cinq langues', manque);

  console.log(`\n${ko ? '❌' : '✅'} audit-parcours-recherche : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
