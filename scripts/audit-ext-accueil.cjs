#!/usr/bin/env node
// audit-ext-accueil (23 déc., ext. 5.783 `premierspas` · `reponsesarticle` · `lotgroupe` · `vacancespage`) — le VRAI
// background.js dans un vm (scripts/_fond-vm.cjs : fausse base à état, faux Vinted qui compte, la page vinted.fr exécutée).
//  R. LES RÉPONSES DE CHAQUE ARTICLE
//   R1 le bloc <reponses-article-regle> est le même dans src/reponsesArticle.js et background.js (--recopie le refait) ;
//   R2 la règle : un sujet noté demandé ⇒ SA réponse mot pour mot ; noté + non noté (ou prix, dispo…) ⇒ à lui ; rien de noté ⇒ null ;
//   R3 le panneau : poser / lire / retirer PAR IDENTITÉ (l'article du fil), jamais sans article lu ; rangé dans la ligne dédiée ;
//   R4 les réponses rapides du panneau : SES réponses d'abord (prio), le modèle générique de la même catégorie retiré ;
//   R5 la réponse automatique : SA réponse notée part, sans IA ni modèle ; sujet noté + sujet sans réponse ⇒ à lui ;
//      ligne des réponses pas lue ⇒ rien ce passage.
//  L. L'OFFRE GROUPÉE
//   L1 membre exclu ⇒ dans aucun lot ; liste d'exclusion pas lue ⇒ aucun lot ;
//   L2 la ligne de l'app `vrm_lots_{uid}` : seulement les lots au prix calculé (≥ somme des planchers) ; sans plancher ⇒ compté ;
//   L3 envoyer à un membre exclu ⇒ rien ne part (aucun geste dans la page) ;
//   L4 la commande « lot » de la file : SA confirmation exigée, arguments par identité (pas de pseudo, 2 à 10 articles) ;
//   L5 la commande sur un autre compte que celui de l'onglet ⇒ rien ne part, dit.
//  V. LE MODE VACANCES EN UN CLIC
//   V1 « Partir » (ce compte) : pause posée, le natif par la requête APPRISE depuis la page (une écriture, son profil), RELU ⇒ fait ;
//   V2 la pause : gardeStricte, garde, porteDiscretion refusent (code vacances) ; le geste vacances lui-même passe ; sauté compté ;
//   V2b le bordereau passe même en vacances (liste blanche `VACANCES_PERMIS`), un message non ;
//   V3 « Tous mes comptes » : l'autre compte reste « en file » (aucune écriture) jusqu'à ce que SON onglet soit ouvert ;
//   V4 relecture qui ne montre pas l'état ⇒ jamais « fait » ;
//   V5 « Je suis rentré » : pause levée, natif rouvert là où VRM l'a posé seulement, déjà en vacances avant ⇒ intouché ; sautés dits ;
//   V6 la liste blanche : un autre profil, un autre chemin, un GET ⇒ refusés, rien ne part ;
//   V7 sans recette apprise ⇒ l'interrupteur (interface), aucune requête fabriquée ;
//   V8 la commande de l'app (`mettreVacancesVinted`) prend le même chemin (fait, relu).
//  P. PREMIERS PAS
//   P1 l'installation ouvre le parcours, une mise à jour non ; P2 chaque étape cochée sur un état RÉEL (session, compte de
//   l'onglet connu, journal ou essai de l'atelier, cadence rangée), jamais sur un geste « suivant » ; P3 « Passer » ferme pour de
//   bon ; P4 tout fait ⇒ fini, ne revient plus.
// --prouve : chaque garde retirée dans une copie ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const F_REGLE = path.join(R, 'src/reponsesArticle.js'), F_BG = path.join(R, 'vinted-sync-extension/background.js');
const DEB = '// <reponses-article-regle>', FIN = '// </reponses-article-regle>';
const bloc = (t) => { const i = t.indexOf(DEB), j = t.indexOf(FIN); return i < 0 || j < 0 ? null : t.slice(i, j + FIN.length); };
if (process.argv.includes('--recopie')) {
  const b = bloc(fs.readFileSync(F_REGLE, 'utf8')); const bg = fs.readFileSync(F_BG, 'utf8'); const vieux = bloc(bg);
  if (!b || !vieux) { console.log('❌ bloc introuvable'); process.exit(1); }
  fs.writeFileSync(F_BG, bg.replace(vieux, () => b)); console.log('✅ bloc <reponses-article-regle> recopié'); process.exit(0);
}
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();

// ── --prouve : chaque garde affaiblie dans une copie ⇒ rouge ──
const MUTATIONS = {
  'pause-gardestricte': ["  if (!(opts.secu && opts.secu.sorte === 'vacances')) { const vp = await pauseVacancesVrm(uid, opts.sorte || (opts.secu && opts.secu.sorte) || 'clic'); if (vp) return vp; }\n", ''],
  'pause-garde': ["  { const vp = await pauseVacancesVrm(uid, (opts && opts.sorte) || 'auto'); if (vp) return vp; }\n", ''],
  'pause-porte': ["  { const vp = await pauseVacancesVrm(u, sorte); if (vp) return vp; }", ''],
  'vacances-bordereau-refuse': ["const VACANCES_PERMIS = Object.freeze(['bordereau']);", "const VACANCES_PERMIS = Object.freeze([]);"],
  'vacances-tout-permis': ["  if (VACANCES_PERMIS.includes(String(sorte || ''))) return null;", "  if (VACANCES_PERMIS.includes(String(sorte || '')) || sorte) return null;"],
  'relu-pas-exige': ["  if (r.vu !== true) return { ok: false, code: 'pas-vu', raison: \"Vinted a répondu, mais le nouvel état n'est pas encore relu : regarde tes réglages sur vinted.fr (rien ne sera renvoyé).\" };\n  await noterVacancesVues(u, voulu);\n  await noterEtatVacances(u, voulu, recette ?", "  await noterVacancesVues(u, voulu);\n  await noterEtatVacances(u, voulu, recette ?"],
  'liste-blanche': ["  if (!ecritureVacancesPermise(meth, adresse, profilId)) {", "  if (false) {"],
  'autre-profil': ["  return !n || (!!profilId && n[1] === String(profilId));", "  return true;"],
  'retour-rouvre-tout': ["const natif = x.avant === false ? 'rouvrir' : x.avant === true ? 'laisser' : 'verifier';", "const natif = 'rouvrir';"],
  'file-autre-compte': ["    if (String(ouvert || '') !== String(u)) return null;   // l'onglet de CE compte", "    if (false) return null;   // l'onglet de CE compte"],
  'lot-exclu-liste': ["    if (ex === true) exclus.add(rcv);", ''],
  'lot-exclu-geste': ["  { const ex = await membreExclu(o.uid, receiver, 'lot'); if (ex !== false) {", "  { const ex = false; if (ex !== false) {"],
  'lot-sans-plancher-publie': ["(g) => g && g.offre && g.offre.ok === true && !g.deja && !g.exclu", "(g) => g && !g.deja"],
  'lot-confirmation': ["const ADIST_CONFIRMER = ['accepter', 'republier', 'favoris', 'supprimer', 'modifier', 'lot', 'remettre'];", "const ADIST_CONFIRMER = ['accepter', 'republier', 'favoris', 'supprimer', 'modifier', 'remettre'];"],   // (24 déc.) ancre réparée : « remettre » ajouté (5.770)
  'lot-autre-compte': ["  if (String(ouvert) !== u) return { accepte: false, rienParti: true, code: 'vinted-autre'", "  if (false) return { accepte: false, rienParti: true, code: 'vinted-autre'"],
  'note-ignoree': ["      if (dNote) {\n        traitees++;", "      if (false) {\n        traitees++;"],
  'notes-pas-lues': ["    if (notesLg === null) return 0;\n", ''],
  'note-generique-garde': ["    propositions: (r.propositions || []).filter((p) => !couv.includes(p.cat)) };", "    propositions: r.propositions || [] };"],
  'pp-coche-sans-etat': ["    { id: 'repub', fait: !!repub, comment: repub || '' },", "    { id: 'repub', fait: true, comment: repub || '' },"],
  'pp-maj-rouvre': ["function premiersPasInstalle(d) { if (d && d.reason === 'install')", "function premiersPasInstalle(d) { if (d)"],
  'pp-passer-oublie': ["  let ouvert = Number(s.aOuvrir) > 0 && !(Number(s.passe) > 0) && !(Number(s.fini) > 0);", "  let ouvert = Number(s.aOuvrir) > 0 && !(Number(s.fini) > 0);"],
  'pp-nuage-ignore': ["    if (n && (Number(n.fini) > avant || Number(n.passe) > avant)) {", "    if (false) {"],
  'pp-nuage-pas-ecrit': ["if (quoi === 'passer') { await premiersPasPoser({ passe: Date.now() }); await premiersPasNuagePoser('passe');", "if (quoi === 'passer') { await premiersPasPoser({ passe: Date.now() });"],
};
if (process.argv.includes('--prouve')) {
  const src = fs.readFileSync(F_BG, 'utf8');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'accueil-'));
  let rouges = 0, n = 0;
  for (const [nom, [a, b]] of Object.entries(MUTATIONS)) {
    n++;
    if (!src.includes(a)) { console.log(`❌ ${nom} : motif introuvable`); continue; }
    const f = path.join(dir, nom + '.js'); fs.writeFileSync(f, src.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 140) : ''}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

const BG = fs.readFileSync(argSrc, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const { faireFond } = require('./_fond-vm.cjs');
const UID = '111', UID2 = '222', PID = '9990001', ITEM = '7002', CONV = '654';
const ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton', username: 'shop_un' };
const ACC2 = { vinted_user_id: UID2, domain: 'www.vinted.fr', access_token: 'jeton2', username: 'shop_deux' };
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 };
const JETON = 'jeton-de-la-page-0123456789abcdef';
const RECETTE = { on: { methode: 'PUT', chemin: '/api/v2/users/{moi}', corps: JSON.stringify({ user: { is_on_holiday: true } }), cle: ['user', 'is_on_holiday'] },
  off: { methode: 'PUT', chemin: '/api/v2/users/{moi}', corps: JSON.stringify({ user: { is_on_holiday: false } }), cle: ['user', 'is_on_holiday'] } };
const conv = (question) => ({ capturedAt: new Date().toISOString(), payload: { conversation: { id: Number(CONV), opposite_user: { id: 888, login: 'c8' }, transaction: { id: 56, item_id: Number(ITEM), current_user_side: 'seller' },
  messages: [{ entity_type: 'message', created_at_ts: Math.floor(Date.now() / 1000) - 60, entity: { user_id: 888, body: question } }] } } });

(async () => {
  // ── R1 / R2 ──
  const b = bloc(BG);
  dit(!!b && (argSrc !== F_BG || b === bloc(fs.readFileSync(F_REGLE, 'utf8'))), 'R1 le bloc <reponses-article-regle> est le même dans la règle partagée et le fond');
  const c0 = {}; try { vm.runInNewContext((b || '') + '\n;globalThis.__f = { rartDecision, rartSujetsQuestion, rartAvecNote, rartNotesDe, rartCategoriesCouvertes };', c0); } catch (e) { dit(false, 'R2 bloc exécutable', e.message); }
  const M = c0.__f || {};
  if (M.rartDecision) {
    const N = [{ id: 'aaaa', sujet: 'taille', texte: 'Elles taillent normalement.' }, { id: 'bbbb', sujet: 'defauts', texte: 'Une petite marque sur le talon gauche.' }];
    const d1 = M.rartDecision(N, ['taille'], []);
    dit(d1 && d1.texte === 'Elles taillent normalement.', 'R2 un sujet noté demandé ⇒ SA réponse, mot pour mot', JSON.stringify(d1));
    const d2 = M.rartDecision(N, ['taille', 'boite'], []);
    dit(d2 && d2.aLui === true && d2.manque.includes('boite') && !d2.texte, 'R2 un sujet noté + un sujet sans réponse ⇒ à lui (jamais une moitié inventée)', JSON.stringify(d2));
    const d3 = M.rartDecision(N, ['taille'], ['prix']);
    dit(d3 && d3.aLui === true, 'R2 noté + une question de prix ⇒ à lui', JSON.stringify(d3));
    dit(M.rartDecision(N, ['envoi'], []) === null && M.rartDecision([], ['taille'], []) === null, 'R2 rien de noté pour ce qui est demandé ⇒ null (la décision d’avant)');
    const d5 = M.rartDecision(N, ['etat'], []);
    dit(d5 && d5.texte === 'Une petite marque sur le talon gauche.', 'R2 « état » est couvert par SES défauts notés');
    dit(JSON.stringify(M.rartSujetsQuestion('Il y a la boîte ? des taches ?', [])) === JSON.stringify(['boite', 'defauts']) && JSON.stringify(M.rartSujetsQuestion('ok', [{ cat: 'taille' }])) === '["taille"]', 'R2 les sujets d’une question (mots propres + catégories)', JSON.stringify(M.rartSujetsQuestion('Il y a la boîte ? des taches ?', [])));
    dit(M.rartAvecNote({}, 'pseudo', { id: 'cccc', sujet: 'taille', texte: 'x' }) === undefined && M.rartAvecNote({}, ITEM, { id: 'cccc', sujet: 'inconnu', texte: 'x' }) === undefined, 'R2 une note sans identité d’article ou au sujet inconnu ne s’écrit pas');
    dit(M.rartNotesDe(null, ITEM) === null, 'R2 ligne pas lue ⇒ null (pas « aucune »)');
  }

  // ── R3 / R4 — le panneau ──
  {
    const lignes = { ['harvest_' + UID + '_conv_' + CONV]: conv('Bonjour, quelle pointure elles taillent ?'), ['harvest_' + UID + '_inbox']: { payload: { conversations: [{ id: Number(CONV) }] } } };
    const f = faireFond({ src: argSrc, lignes, connecte: UID, comptes: [ACC] });
    const c = f.ctx;
    if (typeof c.reponsesArticleCarte !== 'function') dit(false, 'R3 reponsesArticleCarte existe');
    else {
      const r0 = await c.reponsesArticleCarte({ quoi: 'poser', conv: '999', sujet: 'taille', texte: 'Taille normalement.' }, ONGLET);
      dit(r0 && r0.ok === false && r0.code === 'article' && !f.lignes.vrm_reponses_article, 'R3 conversation sans article lu ⇒ rien n’est rangé, dit', JSON.stringify(r0));
      const r1 = await c.reponsesArticleCarte({ quoi: 'poser', conv: CONV, sujet: 'taille', texte: 'Elles taillent normalement, prends ta pointure.', item: '1234567' }, ONGLET);
      const L = f.lignes.vrm_reponses_article;
      const n = L && L.articles && L.articles[ITEM];
      dit(r1 && r1.ok && n && n.length === 1 && n[0].sujet === 'taille' && !(L.articles['1234567']), 'R3 posée sur l’article du FIL (identité), jamais sur un id venu du panneau ; ligne dédiée', JSON.stringify({ r1, L }));
      const r2 = await c.reponsesArticleCarte({ quoi: 'lire', conv: CONV }, ONGLET);
      dit(r2 && r2.ok && r2.notes.length === 1, 'R3 relue par la conversation');
      const r3 = await c.reponsesArticleCarte({ quoi: 'poser', conv: CONV, sujet: 'inconnu', texte: 'x' }, ONGLET);
      dit(r3 && r3.ok === false && r3.code === 'invalide', 'R3 sujet inconnu refusé');
      // R4 — les réponses rapides
      c.rrReglageLu = async () => ({ v: 1, modeles: {}, revelerMini: false });
      c.rrVariablesAnnonce = async () => ({ vars: { article: 'Nike', taille: '42' }, partie: false });
      const rr = await c.reponsesRapidesCarte({ conv: CONV, langue: 'fr' }, ONGLET);
      const nt = rr && rr.notees;
      dit(Array.isArray(nt) && nt.length === 1 && nt[0].prio === true && /taillent normalement/.test(nt[0].texte), 'R4 SES réponses de cet article arrivent dans le panneau, en tête (la question les demande)', JSON.stringify(rr && { nt, p: rr.propositions }));
      dit(rr && Array.isArray(rr.propositions) && !rr.propositions.some((p) => p.cat === 'taille'), 'R4 le modèle générique « taille » n’est plus proposé à côté (jamais deux réponses contradictoires)', JSON.stringify(rr && rr.propositions));
      const id = n && n[0].id;
      const r5 = await c.reponsesArticleCarte({ quoi: 'retirer', conv: CONV, id }, ONGLET);
      dit(r5 && r5.ok && r5.notes.length === 0, 'R3 retirée sur son toucher');
    }
  }

  // ── R5 — la réponse automatique ──
  {
    const ra = async ({ notes, question, lectureKO }) => {
      const L2 = { ['harvest_' + UID + '_inbox']: { payload: { conversations: [{ id: Number(CONV) }] } }, ['harvest_' + UID + '_conv_' + CONV]: conv(question) };
      if (notes) L2.vrm_reponses_article = { v: 1, articles: { [ITEM]: notes } };
      const Fd = faireFond({ src: argSrc, lignes: L2, connecte: UID, comptes: [ACC], lectureKO: lectureKO ? (u) => /vrm_reponses_article/.test(u) : () => false });
      const c = Fd.ctx; const notesJ = [], iaR = [], julien = [];
      c.bleamCompte = async () => ({ repondreAcheteurs: { actif: true, allumeAt: 1 } }); c.precieuxBloque = async () => false; c.garde = async () => null; c.lireFreinRepub = async () => null;
      c.secuGeste = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.membreExclu = async () => false;
      c.raLigne = async () => ({ j: [] }); c.raJournal = async () => [];
      c.raNoter = async (u, e) => { notesJ.push(e); return true; };
      c.raPrevenir = async (u, e) => { julien.push(e); };
      c.etatsAnnonces = async () => ({ de: () => 'en_vente' });
      c.donneesInfosPage = async () => ({ parId: {} }); c.offreAutoReglages = async () => ({ mins: {}, achats: {} }); c.offresHistLire = async () => ({});
      c.raDecider = () => ({ geste: 'message', cle: CONV + ':x', langue: 'fr', type: 'info', question });
      c.raRediger = async () => { iaR.push(1); return { texte: 'Réponse inventée par l’IA', source: 'ia' }; };
      c.raDemanderIA = async () => { iaR.push(1); return null; };
      c.interfaceVinted = async () => ({ ok: true });
      let err = null; try { await c.raTick(UID); } catch (e) { err = e.message; }
      return { notesJ, ia: iaR.length, julien, err };
    };
    const N = [{ id: 'aaaa', sujet: 'taille', texte: 'Elles taillent normalement, prends ta pointure.' }];
    const x1 = await ra({ notes: N, question: 'Bonjour, elles taillent comment ?' });
    const e1 = x1.notesJ.find((e) => e.nouveau);
    dit(e1 && e1.texte === N[0].texte && e1.source === 'note' && x1.ia === 0, 'R5 la question demande un sujet noté ⇒ SA réponse part (prévue), mot pour mot, sans IA', JSON.stringify(x1).slice(0, 500));
    const x2 = await ra({ notes: N, question: 'Elles taillent comment ? Il y a la boîte ?' });
    const e2 = x2.notesJ.find((e) => e.nouveau);
    dit(e2 && e2.geste === 'au_vendeur' && !e2.texte && x2.ia === 0, 'R5 noté + non noté ⇒ à lui, rien ne part, aucune IA', JSON.stringify(x2).slice(0, 500));
    const x3 = await ra({ notes: null, question: 'Elles taillent comment ?' });
    dit(x3.ia === 1, 'R5 témoin : sans réponse notée, la rédaction d’avant (IA ou règles) reste', JSON.stringify(x3).slice(0, 300));
    const x4 = await ra({ notes: N, question: 'Elles taillent comment ?', lectureKO: true });
    dit(x4.notesJ.length === 0 && x4.ia === 0, 'R5 ligne des réponses pas lue ⇒ aucune réponse seule ce passage', JSON.stringify(x4).slice(0, 300));
  }

  // ── L — l'offre groupée ──
  {
    const monterL = ({ exclus, exclusKO, mini = true } = {}) => {
      const lignes = {};
      if (exclus) lignes.vrm_crm_exclus = { v: 1, liste: exclus };
      const f = faireFond({ src: argSrc, lignes, connecte: UID, comptes: [ACC], lectureKO: exclusKO ? (u) => /vrm_crm_exclus/.test(u) : () => false });
      const c = f.ctx; f.gestes = [];
      const tous = [{ id: 'n1', itemId: '5001', rcv: '501', pseudo: 'p1', prix: 40 }, { id: 'n2', itemId: '5002', rcv: '501', pseudo: 'p1', prix: 50 },
        { id: 'n3', itemId: '5003', rcv: '502', pseudo: 'p2', prix: 30 }, { id: 'n4', itemId: '5004', rcv: '502', pseudo: 'p2', prix: 35 },
        { id: 'n5', itemId: '5005', rcv: '503', pseudo: 'p3', prix: 60 }, { id: 'n6', itemId: '5006', rcv: '503', pseudo: 'p3', prix: 70 }];
      c.apercuCarteFrais = async () => ({ ok: true, apercu: { tous } });
      c.liensFavorisNotif = async () => new Map(tous.map((x) => [x.id, 'https://www.vinted.fr/x']));
      c.destinataireDeFavori = (x) => (tous.find((y) => y.id === x.id) || {}).rcv || '';
      c.lienFavoriProfond = () => null; c.pageFavoriNative = () => null;
      // planchers : 501 (prix mini), 502 (achat), 503 AUCUN ⇒ pas proposé
      c.offreAutoReglages = async () => ({ mins: mini ? { 5001: 30, 5002: 35 } : {}, achats: mini ? { 5003: 20, 5004: 20 } : {} });
      c.bleamCompte = async () => ({ lotFavoris: { taux: 10 } });
      c.interfaceVinted = async (acc, g) => { f.gestes.push(g); return { ok: true, conv: 'c1' }; };
      c.gardeStricte = async () => null; c.gardePrixEcriture = async () => ({ ok: true });
      return f;
    };
    let f = monterL({ exclus: [{ site: 'vinted', id: '502' }] });
    let L = await f.ctx.lotsFavorisDe(UID);
    const rec = (L && L.lots || []).map((g) => g.receiver).sort();
    dit(L && L.ok && JSON.stringify(rec) === '["501","503"]', 'L1 un membre exclu n’entre dans aucun lot', JSON.stringify(L && { ok: L.ok, rec, r: L.raison }));
    await new Promise((ok) => setTimeout(ok, 50));
    const P = f.lignes['vrm_lots_' + UID];
    // ⚠️ 29 déc. (Julien, 20 h 44 : « pas de question de prix minimum… c'est 5 % par rapport au prix auquel ça s'affichait ») : le lot d'un
    //   favori = somme − SON taux, SANS plancher (`lrOffreLot(…, true)`) — remplace « le lot sans plancher est compté, pas proposé » (5.783).
    //   501 (90 €) et 503 (130 €, aucun plancher) sont proposés tous les deux, à la somme − 10 % au centime ; 502 (exclu) n'y est pas.
    dit(P && Array.isArray(P.lots) && JSON.stringify(P.lots.map((g) => [g.receiver, g.sommeC, g.prixC, g.items.length]).sort()) === '[["501",9000,8100,2],["503",13000,11700,2]]' && P.sansPlancher === 0, 'L2 la ligne de l’app : chaque lot (membre non exclu) au prix de la somme − SON taux, sans plancher (29 déc.)', JSON.stringify(P));
    f = monterL({ exclusKO: true });
    L = await f.ctx.lotsFavorisDe(UID);
    dit(L && L.ok === false && L.code === 'exclusion', 'L1 liste d’exclusion pas relue ⇒ aucun lot', JSON.stringify(L));
    f = monterL({ exclus: [{ site: 'vinted', id: '501' }] });
    const r3 = await f.ctx.envoyerLotFavori({ uid: UID }, { items: ['5001', '5002'], prix: 81, confirme: true }, '501');
    dit(r3 && r3.ok === false && r3.code === 'exclu' && f.gestes.length === 0, 'L3 envoyer à un membre exclu ⇒ rien ne part (aucun geste dans la page)', JSON.stringify({ r3, g: f.gestes }));
    const c = f.ctx;
    const base = { v: 1, geste: 'lot', site: 'vinted', compte: UID, pour: '00000000-0000-4000-8000-000000000001', args: { receiver: '501', prix: 81, items: ['5001', '5002'] } };
    const avecE = (d) => Object.assign({}, d, { empreinte: c.adistEmpreinte(d) });
    const a1 = c.adistCommande(avecE(base));
    const a2 = c.adistCommande(avecE(Object.assign({}, base, { confirme: true })));
    const a3 = c.adistCommande(avecE(Object.assign({}, base, { confirme: true, args: { receiver: 'pseudo_501', prix: 81, items: ['5001', '5002'] } })));
    const a4 = c.adistCommande(avecE(Object.assign({}, base, { confirme: true, args: { receiver: '501', prix: 81, items: ['5001'] } })));
    dit(a1 && a1.refus === 'confirmation' && a2 && !a2.refus && a2.args.receiver === '501' && a3 && a3.refus === 'arguments' && a4 && a4.refus === 'arguments', 'L4 la commande « lot » : SA confirmation exigée, la personne par son n°, 2 articles au moins', JSON.stringify({ a1, a2, a3, a4 }));
    f = monterL({});
    f.ctx.compteConnecte = async () => UID2;
    const r5 = await (f.ctx.lotDepuisFile || (async () => ({ absent: true })))(UID, { receiver: '501', prix: 81, items: ['5001', '5002'] });
    dit(r5 && r5.accepte === false && r5.rienParti === true && r5.code === 'vinted-autre' && f.gestes.length === 0, 'L5 un autre compte dans l’onglet ⇒ rien ne part, dit', JSON.stringify(r5));
    f = monterL({});
    const r6 = await (f.ctx.lotDepuisFile || (async () => ({ absent: true })))(UID, { receiver: '501', prix: 81, items: ['5001', '5002'] });
    dit(r6 && r6.accepte === true && f.gestes.join(',') === 'favoriOuvrir,message', 'L5 témoin : le bon compte ⇒ le lot part par le chemin du panneau (ouverture, message)', JSON.stringify({ r6, g: f.gestes }));
  }

  // ── V — le mode vacances ──
  {
    const monterV = ({ recette = true, relu = true, avant = { [UID]: false, [UID2]: false }, connecte = UID } = {}) => {
      const etat = { [PID]: avant[UID], '9990002': avant[UID2] };
      const lignes = { ['harvest_' + UID + '_profile']: { payload: { user: { id: Number(PID) } } }, ['harvest_' + UID2 + '_profile']: { payload: { user: { id: 9990002 } } } };
      if (recette) lignes.vinted_vacances_recette = { recettes: RECETTE };
      const store = { vrmVacancesVues: Object.fromEntries(Object.entries(avant).filter(([, v]) => typeof v === 'boolean').map(([u, v]) => [u, { v, at: Date.now() }])) };
      let co = connecte;
      const f = faireFond({ src: argSrc, lignes, store, connecte, comptes: [ACC, ACC2], vinted: (e) => {
        const m = /^\/api\/v2\/users\/(\d+)$/.exec(e.chemin);
        if (m && e.methode === 'PUT') { try { if (relu) etat[m[1]] = JSON.parse(e.corps).user.is_on_holiday; } catch (_) {} return { status: 200, body: { code: 0 } }; }
        if (e.chemin === '/api/v2/users/current' && e.methode === 'GET') { const pid = co === UID ? PID : '9990002'; return { status: 200, body: { user: { id: Number(pid), is_on_holiday: etat[pid] } } }; }
        return { status: 404, body: {} };
      } });
      f.ctx.document = { cookie: 'anon_id=a', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
      f.ctx.secuGeste = async () => null; f.ctx.porteDiscretion0 = f.ctx.porteDiscretion;
      f.clics = [];
      const bg = f.ctx.interfaceVinted;
      f.ctx.interfaceVinted = async (acc, g, d, op) => { f.clics.push(g); if (g === 'vacances') return { ok: true, vu: true, status: 200 }; return bg(acc, g, d, op); };
      f.changer = (u) => { co = u; f.ctx.compteConnecte = async () => u; f.ctx.activeAccountId = async () => u; };
      f.etat = etat;
      return f;
    };
    const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
    const C = (f, u) => ((f.lignes.vrm_vacances_vrm || {}).comptes || {})[u] || {};
    // V1
    let f = monterV();
    if (typeof f.ctx.vacancesVrmCarte !== 'function') dit(false, 'V1 vacancesVrmCarte existe');
    else {
      const r0 = await f.ctx.vacancesVrmCarte({ quoi: 'partir', portee: 'compte' }, ONGLET);
      dit(r0 && r0.ok === false && r0.code === 'confirmation' && !f.lignes.vrm_vacances_vrm && !ecr(f).length, 'V1 sans SA confirmation : rien n’est posé, rien ne part');
      const r1 = await f.ctx.vacancesVrmCarte({ quoi: 'partir', portee: 'compte', confirme: true }, ONGLET);
      const W = ecr(f);
      const corps = W[0] ? JSON.parse(W[0].corps) : null;
      dit(C(f, UID).pause === true && C(f, UID).avant === false && W.length === 1 && W[0].methode === 'PUT' && W[0].chemin === '/api/v2/users/' + PID && W[0].origine === 'page' && corps && corps.user.is_on_holiday === true && !Object.keys(W[0].entetes || {}).some((k) => /^authorization$/i.test(k)),
        'V1 « Partir » : pause posée ; UNE écriture depuis la page (son profil, le seul booléen), aucun Authorization', JSON.stringify({ c: C(f, UID), W: W.map((x) => x.methode + ' ' + x.chemin + ' ' + x.origine + ' ' + x.corps) }));
      dit(C(f, UID).etat === 'fait' && f.j.vinted.some((v) => v.methode === 'GET' && v.chemin === '/api/v2/users/current') && r1 && r1.comptes.find((x) => x.uid === UID).natif === true, 'V1 « fait » seulement RELU (profil relu : en vacances)', JSON.stringify({ c: C(f, UID), r1 }));
      // V2
      const g1 = await f.ctx.gardeStricte(UID, ACC, {});
      const g2 = await f.ctx.garde(UID, ACC, { sorte: 'offre' });
      const g3 = await f.ctx.porteDiscretion(UID, 'favori');
      const g4 = await f.ctx.gardeStricte(UID, ACC, { secu: { sorte: 'vacances', mode: 'clic' } });
      dit(g1 && g1.code === 'vacances' && g2 && g2.code === 'vacances' && g3 && g3.code === 'vacances' && g4 === null, 'V2 en vacances : son clic, les automatismes et la porte de discrétion refusent (vacances) ; le geste vacances passe', JSON.stringify({ g1: g1 && g1.code, g2: g2 && g2.code, g3: g3 && g3.code, g4 }));
      // V2b (24 déc., train ext 18) le bordereau passe MÊME en vacances (liste blanche `VACANCES_PERMIS`) ; rien d'autre.
      const gb1 = await f.ctx.gardeStricte(UID, ACC, { sorte: 'bordereau' });
      const gb2 = await f.ctx.garde(UID, ACC, { sorte: 'bordereau' });
      const gb3 = await f.ctx.porteDiscretion(UID, 'bordereau');
      const gm = await f.ctx.gardeStricte(UID, ACC, { sorte: 'message' });
      dit(!(gb1 && gb1.code === 'vacances') && !(gb2 && gb2.code === 'vacances') && !(gb3 && gb3.code === 'vacances') && gm && gm.code === 'vacances',
        'V2b en vacances : le bordereau passe (son clic, l’automatique, la porte) ; un message reste refusé', JSON.stringify({ gb1: gb1 && gb1.code, gb2: gb2 && gb2.code, gb3: gb3 && gb3.code, gm: gm && gm.code }));
      const g5 = await f.ctx.gardeStricte(UID2, ACC2, { lecture: true });
      await new Promise((ok) => setTimeout(ok, 50));
      dit(C(f, UID).sautes && C(f, UID).sautes.offre && C(f, UID).sautes.offre.n === 1, 'V2 le geste mis de côté est compté (une fois par quart d’heure et par sorte)', JSON.stringify(C(f, UID).sautes));
      void g5;
      // V5
      const avantRetour = ecr(f).length;
      const r5 = await f.ctx.vacancesVrmCarte({ quoi: 'rentrer', confirme: true }, ONGLET);
      const W5 = ecr(f).slice(avantRetour);
      dit(C(f, UID).pause === false && W5.length === 1 && JSON.parse(W5[0].corps).user.is_on_holiday === false && C(f, UID).etat === 'fait' && r5.repris && r5.repris[UID] && r5.repris[UID].sautes.offre.n === 1, 'V5 « Je suis rentré » : pause levée, le natif rouvert (VRM l’avait posé), relu ; ce qui a été sauté est dit', JSON.stringify({ c: C(f, UID), r5: r5 && r5.repris, W5: W5.map((x) => x.corps) }));
      const g6 = await f.ctx.gardeStricte(UID, ACC, {});
      dit(!(g6 && g6.code === 'vacances'), 'V5 après le retour, les gestes repartent (plus de refus « vacances »)', JSON.stringify(g6));
    }
    // V3 — tous mes comptes
    f = monterV();
    if (typeof f.ctx.vacancesVrmCarte === 'function') {
      const r = await f.ctx.vacancesVrmCarte({ quoi: 'partir', portee: 'tous', confirme: true }, ONGLET);
      const W = ecr(f);
      dit(C(f, UID).etat === 'fait' && C(f, UID2).pause === true && C(f, UID2).etat === 'en-file' && W.length === 1 && r.comptes.find((x) => x.uid === UID2).etat === 'en-file', 'V3 « Tous mes comptes » : l’autre compte est en pause mais son natif reste « en file » (aucune écriture) tant que son onglet n’est pas ouvert', JSON.stringify({ c2: C(f, UID2), W: W.map((x) => x.chemin) }));
      await f.ctx.vacancesFileTick();
      dit(ecr(f).length === 1 && C(f, UID2).etat === 'en-file', 'V3 le passage suivant, onglet toujours sur l’autre compte ⇒ rien ne part');
      await f.ctx.vacancesAppliquerUn(UID2);
      dit(ecr(f).length === 1 && C(f, UID2).etat === 'en-file' && !Number(C(f, UID2).essais), 'V3 appliquer le compte 2 pendant que l’onglet montre le compte 1 ⇒ rien n’est tenté (compte de l’onglet seulement ; aucun essai compté)', JSON.stringify(C(f, UID2)));
      f.changer(UID2);
      await f.ctx.vacancesFileTick();
      const W2 = ecr(f);
      dit(W2.length === 2 && W2[1].chemin === '/api/v2/users/9990002' && C(f, UID2).etat === 'fait', 'V3 son onglet ouvert ⇒ appliqué, relu, « fait »', JSON.stringify({ c2: C(f, UID2), W: W2.map((x) => x.chemin) }));
    }
    // V4 — pas relu
    f = monterV({ relu: false });
    if (typeof f.ctx.vacancesVrmCarte === 'function') {
      await f.ctx.vacancesVrmCarte({ quoi: 'partir', portee: 'compte', confirme: true }, ONGLET);
      dit(C(f, UID).etat !== 'fait' && C(f, UID).etat !== 'deja' && C(f, UID).pause === true, 'V4 Vinted répond mais le profil relu ne montre pas les vacances ⇒ jamais « fait »', JSON.stringify(C(f, UID)));
    }
    // V5b — déjà en vacances avant : intouché au retour
    f = monterV({ avant: { [UID]: true, [UID2]: false } });
    if (typeof f.ctx.vacancesVrmCarte === 'function') {
      await f.ctx.vacancesVrmCarte({ quoi: 'partir', portee: 'compte', confirme: true }, ONGLET);
      const r = await f.ctx.vacancesVrmCarte({ quoi: 'rentrer', confirme: true }, ONGLET);
      dit(ecr(f).length === 0 && C(f, UID).pause === false && r.repris[UID].natif === 'laisser', 'V5 déjà en vacances avant : rien envoyé au départ ni au retour (« laisser »)', JSON.stringify({ c: C(f, UID), W: ecr(f).length }));
    }
    // V6 — la liste blanche
    f = monterV();
    const c = f.ctx;
    if (typeof c.ecritureVacancesPermise === 'function') {
      dit(c.ecritureVacancesPermise('PUT', '/api/v2/users/' + PID, PID) && !c.ecritureVacancesPermise('PUT', '/api/v2/users/123', PID) && !c.ecritureVacancesPermise('PUT', '/api/v2/items/123', PID) && !c.ecritureVacancesPermise('DELETE', '/api/v2/users/' + PID, PID) && !c.ecritureVacancesPermise('GET', '/api/v2/users/' + PID, PID),
        'V6 la liste blanche : SON profil seulement, PUT/POST/PATCH ; un autre profil, une annonce, DELETE, GET ⇒ refusés');
      const r = await c.vintedPageVacances(ACC, 'PUT', '/api/v2/users/123', { user: { is_on_holiday: true } }, PID);
      dit(r && r.rienParti && ecr(f).length === 0 && f.j.diags.includes('vacances_req_adresse_refusee') && !f.j.diags.includes('vacances_req_refusee_page'), 'V6 un autre profil ⇒ rien ne part, refusé AVANT la page (la page le refuserait aussi)', JSON.stringify({ r, d: f.j.diags.filter((k) => /vacances/.test(k)) }));
    } else dit(false, 'V6 ecritureVacancesPermise existe');
    // V7 — sans recette : l'interface
    f = monterV({ recette: false });
    if (typeof f.ctx.vacancesNatif === 'function') {
      const r = await f.ctx.vacancesNatif(UID, ACC, true);
      dit(r && r.ok && r.chemin === 'interface' && f.clics.includes('vacances') && ecr(f).length === 0, 'V7 sans recette apprise ⇒ l’interrupteur de ses réglages, aucune requête fabriquée', JSON.stringify({ r, clics: f.clics, W: ecr(f).length }));
    } else dit(false, 'V7 vacancesNatif existe');
    // V8 — la commande de l'app
    f = monterV();
    const r8 = await f.ctx.mettreVacancesVinted({ cmd: 'vacancesVinted', uid: UID, vacances: true, confirme: true });
    dit(r8 && r8.accepte === true && r8.etape === 'fait' && ecr(f).length === 1 && f.etat[PID] === true, 'V8 la commande de l’app prend le même chemin (requête apprise, relue)', JSON.stringify(r8));
  }

  // ── P — premiers pas ──
  {
    const f = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC] });
    const c = f.ctx;
    if (typeof c.premiersPasCarte !== 'function') dit(false, 'P premiersPasCarte existe');
    else {
      if (typeof c.premiersPasInstalle !== 'function') c.premiersPasInstalle = async () => null;
      await c.premiersPasInstalle({ reason: 'update' });
      let r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(r && r.ok && r.ouvrir === false, 'P1 une mise à jour n’ouvre pas le parcours', JSON.stringify(r));
      dit(/onInstalled\.addListener\(\(d\) => \{ sansRejet\(premiersPasInstalle\(d\)/.test(BG), 'P1 branché sur l’installation');
      await c.premiersPasInstalle({ reason: 'install' });
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      const E = (x, id) => (x.etapes || []).find((e) => e.id === id) || {};
      dit(r.ouvrir === true && E(r, 'vrm').fait === true && E(r, 'vinted').fait === true && E(r, 'repub').fait === false && E(r, 'rythme').fait === false && !(r.etapes || []).some((e) => /ia/i.test(e.id)), 'P1 l’installation ouvre le parcours ; session et compte de l’onglet lus ; aucune étape IA', JSON.stringify(r));
      r = await c.premiersPasCarte({ quoi: 'suivant' }, ONGLET);
      dit(E(r, 'repub').fait === false && E(r, 'rythme').fait === false, 'P2 un « suivant » ne coche rien');
      const r0 = await c.premiersPasCarte({ quoi: 'lire' }, { tab: { id: 9, url: 'https://www.leboncoin.fr/' }, url: 'https://www.leboncoin.fr/', frameId: 0 });
      dit(E(r0, 'vinted').fait === false, 'P2 « compte Vinted » pas coché hors de l’onglet vinted.fr');
      f.store.vrmAtelierVerif = { v: 1, uid: UID, at: Date.now(), paires: { 7001: { id: '7001', etat: 'ok' } } };
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(E(r, 'repub').fait === true && E(r, 'repub').comment === 'essai', 'P2 l’ESSAI (vérification de l’atelier passée sur ce compte) coche la republication');
      f.store.vrmAtelierVerif = { v: 1, uid: UID2, at: Date.now(), paires: { 7001: { id: '7001', etat: 'ok' } } };
      f.store.vrmJournal = { [UID]: [{ t: Date.now(), s: 'republiee', a: '1', b: '2' }] };
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(E(r, 'repub').comment === 'vraie', 'P2 une vraie republication au journal de ce compte la coche (l’essai d’un AUTRE compte ne compte pas)');
      f.lignes.main = Object.assign({}, f.lignes.main || {}, { vinted_cadence: { comptes: { [UID]: { actionsHeure: 50, favorisHeure: 15, at: Date.now() } } } });
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(r.fini === true && E(r, 'rythme').fait === true, 'P4 la cadence rangée pour ce compte coche le rythme ; tout fait ⇒ fini', JSON.stringify(r));
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(r.ouvrir === false, 'P4 fini ⇒ le parcours ne revient plus');
      r = await c.premiersPasCarte({ quoi: 'rejouer' }, ONGLET);
      dit(r.ouvrir === true && r.fini === true, 'P rejoué alors que tout est fait : il revoit ses étapes cochées (« tout est prêt »)', JSON.stringify(r));
      f.store.vrmJournal = {};
      f.store.vrmAtelierVerif = null;
      await c.premiersPasCarte({ quoi: 'rejouer' }, ONGLET);
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(r.ouvrir === true, 'P « Revoir les premiers pas » (aide) le rouvre', JSON.stringify({ r, s: f.store.vrmPremiersPas }));
      await c.premiersPasCarte({ quoi: 'passer' }, ONGLET);
      r = await c.premiersPasCarte({ quoi: 'lire' }, ONGLET);
      dit(r.ouvrir === false, 'P3 « Passer » le ferme pour de bon');
      // P5 (23 déc.) « une seule fois », sur tout appareil : fermé est rangé dans SA ligne du nuage ; une AUTRE installation
      // (stockage neuf, même compte VRM) ne le réimpose pas ; « Revoir » (son choix) le rouvre quand même.
      const nuage = f.lignes.vrm_premiers_pas_ext;
      const dn = nuage && (nuage.data || nuage);
      dit(!!dn && Number(dn.passe) > 0, 'P5 « Passer » est rangé dans SA ligne du nuage (jamais main)', JSON.stringify(nuage || null).slice(0, 200));
      const f2 = faireFond({ src: argSrc, lignes: { vrm_premiers_pas_ext: nuage }, connecte: UID, comptes: [ACC] });
      if (typeof f2.ctx.premiersPasCarte === 'function') {
        await f2.ctx.premiersPasInstalle({ reason: 'install' });
        const r2 = await f2.ctx.premiersPasCarte({ quoi: 'lire' }, ONGLET);
        dit(r2.ouvrir === false, 'P5 une autre installation reliée au même compte VRM : jamais réimposé', JSON.stringify(r2).slice(0, 200));
        await f2.ctx.premiersPasCarte({ quoi: 'rejouer' }, ONGLET);
        const r3 = await f2.ctx.premiersPasCarte({ quoi: 'lire' }, ONGLET);
        dit(r3.ouvrir === true, 'P5 « Revoir les premiers pas » (son choix) le rouvre malgré le nuage');
      }
      const f3 = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC], lectureKO: true });
      if (typeof f3.ctx.premiersPasCarte === 'function') {
        await f3.ctx.premiersPasInstalle({ reason: 'install' });
        const r4 = await f3.ctx.premiersPasCarte({ quoi: 'lire' }, ONGLET);
        dit(r4.ouvrir === true, 'P5 base muette ⇒ rien n’est déduit (le parcours reste ouvert, jamais « fini »)', JSON.stringify(r4).slice(0, 160));
      }
{   // (27 déc., v18) la règle est EXÉCUTÉE : trois étapes au plus, dans tous les états ; « Déjà fait » sur une ligne
        const B = fs.readFileSync(path.join(path.dirname(argSrc), 'vrm-badge.js'), 'utf8'), m = /const BASE = \[[\s\S]{0,700}?const montrees = [^\n]*/.exec(B);
        const lire = m && new Function('E', 'tous', m[0] + '\nreturn { montrees, faites };'); let max = 0, juste = !!lire;
        for (let n = 0; lire && n < 32; n++) { const f = Object.fromEntries(['vrm', 'vinted', 'lu', 'repub', 'rythme'].map((k, i) => [k, !!(n & (1 << i))])), r = lire((id) => ({ fait: f[id] }), false); max = Math.max(max, r.montrees.length); if (!(f.vrm && f.vinted && f.lu) && r.montrees.join() !== 'vrm,vinted,lu') juste = false; if (r.montrees.length + (r.faites.length ? 1 : 0) > 3) juste = false; }
        dit(juste && max <= 3, 'P5 le panneau : trois étapes visibles au plus (les faites en une ligne)', String(max)); }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ext-accueil : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
