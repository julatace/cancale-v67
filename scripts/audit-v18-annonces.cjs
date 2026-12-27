#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LOT « ANNONCES » (v18, 27 déc.) — les constats corrigés, EXÉCUTÉS sur le vrai background.js, api/ et src/
//   S  chaque sorte de geste demandée par l'extension est connue du serveur (sinon 400, refusée même à un abonné)
//   R  republication : une annonce déjà supprimée n'est jamais « intacte » ; reprise au plafond ; vendue ⇒ jamais remise ;
//      mise en ligne planifiée gardée (comptes pas lus, frein, autre vendeur) ; « Vinted vérifie » ne stoppe pas la série
//   P  republication programmée : l'heure pleine reporte la suite, un arrêt en route n'est jamais « finie »
//   M  vendue ailleurs : la liste garde l'annonce masquée ; « pas su » ne démasque pas ; un refus de démasquer est retenté
//   B  baisse par règle : sans fiche, prix changé à la main ; `tour` attend
//   V  deux vendeurs VRM dans un Chrome : accord des jetons, choix de compte, journaux, file hors ligne
//   A  permis : serveur muet = attente, repli par sorte ; IA de Chrome dans l'offre ; IA en ligne pas sue
//   C  prix de référence et cycle suivent la nouvelle annonce ; absence ; relances
//  `--src <background.js>` ; `--mutation=nom` ; `--prouve` : chaque mutation doit rendre l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = cheminSource();
const MUT = {
  intacte: ["dejaSupp ? { etat: 'a-refaire', supprime: true, cause, envoi: null } : { etat: 'fait'", "false ? {} : { etat: 'fait'"],
  phrase: ['c.dejaSupprimee === true && r && r.raison ?', 'false ?'],
  reparee: ['(vb.intacte === true || vb.cause === \'sans-id\')) return', 'false) return'],
  quotaReprise: ['const jour = dejaComptee ? null : await gardeJourRepub(uid);', 'const jour = await gardeJourRepub(uid);'],
  vendue404: ["if (v.has(String(id))) { noterDiag('reprise_ancienne_vendue');", "if (false) { noterDiag('reprise_ancienne_vendue');"],
  vendueFermee: ["if (itA && itA.is_closed === true) { noterDiag('reprise_ancienne_vendue');", "if (false) { noterDiag('reprise_ancienne_vendue');"],
  comptesPasLus: ["r = { refaire: true, passager: true, code: 'pas-su',", "r = { refaire: true, code: 'pas-su',"],
  autreVendeur: ["if (job.owner && s && s.user_id && String(s.user_id) !== String(job.owner))", 'if (false)'],
  frein: ["passager: true, code: 'frein-refus', jusqua: Number(fr.jusqua) || 0,", ''],
  verifSerie: ["if (r && (r.etape === 'fait' || (r.etape === 'verification' && r.accepte === true))) {\n      const nouvelId", "if (r && r.etape === 'fait') {\n      const nouvelId"],
  verifLongue: ['if (Date.now() - depuis >= SUIVI_VERIF_TOTAL_MS) {', 'if (n >= SUIVI_VERIF_MAX) {'],
  verifBrouillon: ['if (brouillons >= 2) {', 'if (false) {'],
  progReport: ['if (at && at - depuis < 24 * 3600000) {', 'if (false) {'],
  progFinie: ['if (n > 0 && arret) {', 'if (false) {'],
  demasquerRefus: ["if (!r.ok && !voulu) { noterDiag('demasquer_refus_'", "if (false) { noterDiag('demasquer_refus_'"],
  demasquerReessai: ["(r.etat !== 'masquee' && !rate)", "r.etat !== 'masquee'"],
  lbcReactivee: ["ets[String(r.id)].enLigne === true) corr[k] =", "false) corr[k] ="],
  sansFiche: ["const fiche = fiches[id] && typeof fiches[id] === 'object' ? fiches[id] : {};", 'const fiche = fiches[id]; if (!fiche) continue;'],
  prixMain: ['depuis: Math.max(mise, derniere, change), regle, plancher: plancherBaisse(fiche', 'depuis: Math.max(mise, derniere), regle, plancher: plancherBaisse(fiche'],
  tour: ["'discretion', 'tour', 'prudence'", "'discretion', 'prudence'", (s) => s.replace("|| (r.rienParti === true && Number(r.attendreMs) > 0 && !PRIX_ATT_ARRETS.test(code))", '')],
  accord: ['const a = uid ? choixJetons(comptes[uid]) : null; return a ? a.choix : null;', 'const a = Object.values(comptes)[0]; return a ? a.choix : null;'],
  choix: ['return choixDuVendeur(m && m[String(uid)], await vendeurCourant());', 'const c0 = m && m[String(uid)]; return c0 ? c0.choix : null;'],
  capteJournal: ['e: garde.filter((e) => !e.o || e.o === vendeur).map(', 'e: garde.map('],
  robotJournal: ['      await chrome.storage.local.remove(JOURNAUX_VENDEUR);', ''],
  fileReseau: ['if (x.owner && x.owner !== vendeur) { garde.push(x); continue; }', ''],
  permisMuet: ["if (!pm.ok && pm.raison === 'pas-su' && !pm.sansSession && !pm.inconnu)", 'if (false)'],
  permisSorte: ['const derE = reservee ? meme :', 'const derE = reservee ? des[0] :'],
  permisReserve: ['des.find(([kk, x]) => !SORTES_RESERVEES.includes(sorteDe(kk, x)))', 'des[0]'],
  atelierReport: ["if (!fait && r && r.accepte === false && Number(r.attendreMs) > 0 && a2.etat === 'cours'", 'if (false'],
  iaPasSu: ["['pas-su', 'session', ''].includes(String(j.raison || ''))", 'false', (s) => s.replace('if (!j || (j.ok !== true && false)) {', 'if (false) {')],
  refPrix: ["if (Number.isInteger(ref) && ref > 0) await prixReference('vinted:' + nouveau, ref);", ''],
  cycleSuit: ["const e2 = parCycle ? Object.assign({}, e, { item: nouveau, ancien }) :", 'const e2 = false ? {} :'],
  cycleOrigine: ["debut: t, faits: [], origineC: e.origineC };", "debut: t, faits: [], origineC: 0 };"],
  absence: ['f.messages.length - (apres ? 1 : 0)', 'f.messages.length'],
  relanceRendue: ["await retirerRelance(uid, cle); noterDiag('relance_offre_pas_partie');", "noterDiag('relance_offre_pas_partie');"],
  uuidRelances: ["if (!estIdConv(cid) || !/^\\d{1,20}$/.test(tx)", "if (!/^[1-9]\\d{0,19}$/.test(cid) || !/^\\d{1,20}$/.test(tx)"],
  deuxOrdis: ["a.sorte === 'vente' ? 'msg_vente' : a.sorte === 'evaluation' ? 'msg_evaluation' : null;", 'null;'],
  evalPasApprise: ["plan.actions = plan.actions.filter((x) => !(x && x.sorte === 'eval5')); }", '}'],
};
const argM = (process.argv.find((x) => x.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  const noms = Object.keys(MUT), parts = 4;
  const lancer = (m) => new Promise((fin) => { let s = ''; const p = cp.spawn(process.execPath, [__filename, '--mutation=' + m]); p.stdout.on('data', (d) => { s += d; }); p.on('close', (c) => { const rouge = c === 1 && s.includes('❌'); if (!rouge) rate++; console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge (' + c + ')'}`); fin(); }); });
  (async () => { const q = noms.slice(); await Promise.all(Array.from({ length: Math.min(parts, 2) }, async () => { while (q.length) await lancer(q.shift()); })); process.exit(rate ? 1 : 0); })();
} else {
if (argM) {
  const m = MUT[argM]; let s = fs.readFileSync(BG, 'utf8');
  if (!m || !s.includes(m[0])) { console.log('mutation introuvable : ' + argM); process.exit(2); }
  s = s.split(m[0]).join(m[1]); if (m[2]) s = m[2](s);
  const d = path.join(os.tmpdir(), `bg-v18-annonces-${argM}-${process.pid}.js`); fs.writeFileSync(d, s); BG = d;
  process.on('exit', () => { try { fs.unlinkSync(d); } catch (_) {} });
}
const SRC = fs.readFileSync(BG, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' (a levé)', String(e && e.stack || e).slice(0, 500)); } };
const U = '111', H = 3600000, J = 864e5, iso = (t = Date.now()) => new Date(t).toISOString();
const session = (id) => ({ access_token: 'jeton.' + id, refresh_token: 'r' + id, user_id: id, email: id + '@vrm.test', expires_at: Date.now() + J });
const PH = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
const CORPS = { draft: { id: null, title: 'Basket inventée', description: 'Nickel, boîte d’origine', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [] } };
const coffre = (vb) => ({ id: '9101', uid: U, title: 'Basket inventée', price: 60, desc: 'Nickel, boîte d’origine', photos: PH, versBrouillon: Object.assign({ corps: JSON.stringify(CORPS), at: iso(Date.now() - H), titre: 'Basket inventée', prix: 60, publier: true, uid: U, methode: 'requetes', num: '41' }, vb) });
const page = (f) => { f.ctx.relaisSessionOwner = async () => 'owner-banc'; f.ctx.compteOngletPourAuto = async () => U; f.ctx.document = { cookie: 'anon_id=a', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-page-banc-0123456789' } : null), scripts: [] }; return f; };
const fond = (o) => page(faireFond(Object.assign({ src: BG, connecte: U, cdn: () => ({ status: 200 }) }, o, { store: Object.assign({ __repubRequetes: true, __modifRequetes: true }, o.store || {}) })));
const vbDe = (f) => (f.lignes.coffre_111_9101 || {}).versBrouillon || {};
const ecritures = (f) => f.j.vinted.filter((v) => v.methode !== 'GET').map((v) => v.chemin);
const vinted = (o = {}) => (e) => {
  const c = e.chemin;
  if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(c)) return o.ancienne || { status: 404, body: {} };
  if (e.methode === 'GET' && /\/item_upload\/items\/88001$/.test(c)) return o.nouvelle ? o.nouvelle() : { status: 200, body: { item: Object.assign({}, CORPS.draft, { id: 88001, is_draft: true, assigned_photos: [{ id: 501 }] }) } };
  if (/\/attributes$/.test(c)) return { status: 200, body: { attributes: [] } };
  if (/\/api\/v2\/photos$/.test(c)) return o.photo || { status: 200, body: { id: 501, orientation: 0 } };
  if (/\/item_upload\/drafts$/.test(c)) return o.brouillon || { status: 200, body: { draft: { id: 88001 } } };
  if (/\/completion$/.test(c)) return o.completion || { status: 200, body: { item: { id: 88001 } } };
  if (/\/delete$/.test(c)) return { status: 200, body: {} };
  if (/\/wardrobe\/111\/items/.test(c)) return { status: 200, body: { items: [{ id: 88001, is_draft: false }] } };
  return { status: 404, body: {} };
};

(async () => {
  const P = await import(pathToFileURL(path.join(R, 'api/_lib/plan-regle.js')).href);
  await essai('S', async () => {
    const sortes = new Set();
    const S0 = SRC.replace(/secu: ?\{[^{}]*\}/g, '');   // `secu.sorte` est une autre liste (la sécurité du compte)
    for (const m of S0.matchAll(/(?:gardeStricte|[^\w.]garde)\([^\n]*?[{,] *sorte: ?(?:[^'"\n]{0,40}\? ?)?'([a-z_]+)'(?: : '([a-z_]+)')?/g)) { sortes.add(m[1]); if (m[2]) sortes.add(m[2]); }
    for (const m of SRC.matchAll(/(?:porteDiscretion\([^,\n]+(?:\+ [\w.]+)?, |permisGeste\()'([a-z_]+)'/g)) sortes.add(m[1]);
    const inconnues = [...sortes].filter((x) => !P.SORTES_GESTE.includes(x));
    dit(sortes.size >= 12 && ['message', 'modif_annonce', 'masquer', 'depot', 'evaluation'].every((x) => sortes.has(x)) && !inconnues.length, 'S1 chaque sorte demandée par l’extension est connue du serveur', { inconnues, vues: [...sortes] });
    const pro = [...sortes].every((x) => P.decisionGeste(P.regleVentes({ plan: 'pro' }), 'vinted', x).ok === true);
    const g = (x) => P.decisionGeste(P.regleVentes({ plan: 'gratuit' }), 'vinted', x).ok;
    dit(pro && g('modif_annonce') === true && g('message') === false && g('masquer') === false && g('evaluation') === false, 'S2 Pro : tout permis ; Gratuit : SON « Enregistrer » oui, les automatismes non');
    const O = await import(pathToFileURL(path.join(R, 'api/_lib/offres-serveur.js')).href);
    let st = 0; const res = { setHeader() {}, status(s) { st = s; return this; }, json() { return this; }, end() { return this; }, writeHead(s) { st = s; } };
    await O.routePermis({ headers: {} }, res, { sorte: 'message', site: 'vinted' }, { utilisateurDe: async () => ({ id: 'x' }), accesDe: async () => undefined }).catch(() => {});
    dit(st !== 400, 'S3 la route ne répond plus « demande inconnue » (400) à une réponse automatique', st);
  });

  console.log('R · republication');
  for (const [nom, o] of [['photo refusée', { photo: { status: 422, body: { code: 99 } } }], ['brouillon refusé', { brouillon: { status: 422, body: { code: 99, errors: [] } } }], ['pause 429', { photo: { status: 429, body: {} } }], ['brouillon sans identifiant', { brouillon: { status: 200, body: {} } }]]) await essai('R1 ' + nom, async () => {
    const f = fond({ lignes: { main: {}, coffre_111_9101: coffre({ etat: 'a-refaire', supprime: true, supprimeLe: iso(Date.now() - H) }) }, vinted: vinted(o) });
    const r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true });
    const e = f.ctx.etatRepub(vbDe(f));
    dit(ecritures(f).length > 0 && vbDe(f).etat === 'a-refaire' && e.etat === 'arretee' && e.cachee === true && e.geste === 'reprendre', `R1 ${nom} : l’ancienne est supprimée ⇒ « à refaire », « Reprendre » reste`, { vb: vbDe(f).etat, e, r });
    dit(r && !/intacte|toujours en ligne|rien n'a été supprimé/i.test(String(r.raison)) && /Reprendre/.test(String(r.raison)), `R1 ${nom} : la phrase dit vrai`, r && r.raison);
  });
  await essai('R2', async () => {
    const f = fond({ lignes: { main: {}, coffre_111_9101: coffre({ etat: 'fait', intacte: true, supprime: true, supprimeLe: iso(Date.now() - H) }) }, vinted: vinted() });
    const l = await f.ctx.repubsAFinir(U);
    dit(Array.isArray(l) && l.length === 1 && l[0].cachee === true && l[0].geste === 'reprendre', 'R2 une annonce DÉJÀ abîmée par ce défaut revient dans « À finir »', l);
    const r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true });
    dit(r && r.accepte === true && r.etape === 'attente' && r.deja !== true, 'R2 et « Reprendre » la refait', r);
  });
  const plein = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`coffre_111_${7000 + i}`, { id: String(7000 + i), versBrouillon: { etat: 'fait', supprimeLe: iso(Date.now() - H) } }]));
  const brouillon = { uid: U, corps: JSON.stringify({ draft: Object.assign({}, CORPS.draft, { id: 88001, assigned_photos: [{ id: 501 }] }) }), titre: 'Basket inventée', prix: 60, nPhotos: 1, parVRM: true, ancienId: '9101', etat: 'brouillon', methode: 'requetes' };
  await essai('R3', async () => {
    const f = fond({ lignes: Object.assign({ main: {}, vinted_brouillon_88001: brouillon, coffre_111_9101: coffre({ etat: 'a-publier', supprime: true, supprimeLe: iso(Date.now() - H), draftId: '88001' }) }, plein(29)), vinted: vinted({ nouvelle: () => ({ status: 200, body: { item: Object.assign({}, CORPS.draft, { id: 88001, is_draft: !f.j.vinted.some((v) => /completion/.test(v.chemin)), is_hidden: false, assigned_photos: [{ id: 501 }] }) } }) }) });
    const r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true });
    dit(ecritures(f).some((c) => /88001\/completion/.test(c)) && r && r.accepte === true, 'R3 30 republiées aujourd’hui, la 30e déjà supprimée : « Reprendre » la remet quand même', r);
  });
  await essai('R4', async () => {
    const vendu = { harvest_111_txn_55: { payload: { transaction: { id: 55, item_id: 9101, status: 450 } }, status_title: 'Commande finalisée', item_id: '9101' } };
    const base = () => ({ main: {}, vinted_brouillon_88001: brouillon, coffre_111_9101: coffre({ etat: 'fait', attente: true, publier: false, supprime: false, draftId: '88001' }) });
    let f = fond({ lignes: Object.assign(base(), vendu), vinted: vinted() });
    f.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set(['9101']), tx: new Set() });
    let r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true, valider: true });
    dit(r && r.code === 'ancienne-vendue' && !ecritures(f).length, 'R4 « Valider » : l’ancienne absente et VENDUE ⇒ rien n’est remis en ligne', { r, e: ecritures(f) });
    f = fond({ lignes: base(), vinted: vinted() }); f.ctx.lireVentesProuvees = async () => ({ echec: true, vendus: new Set() });
    r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true, valider: true });
    dit(r && r.accepte === false && !ecritures(f).length, 'R4 ventes pas lues ⇒ rien ne part (« pas su »)', r);
    f = fond({ lignes: base(), vinted: vinted({ ancienne: { status: 200, body: { item: { id: 9101, is_draft: false, is_closed: true } } } }) });
    r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true, valider: true });
    dit(r && r.code === 'ancienne-vendue' && !ecritures(f).length, 'R4 lue FERMÉE ⇒ ni supprimée ni republiée', { r, e: ecritures(f) });
    f = fond({ lignes: base(), vinted: vinted() }); f.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set(), tx: new Set() });
    r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true, valider: true });
    dit(ecritures(f).some((c) => /completion/.test(c)), 'R4 absente et PAS vendue (retirée à la main) ⇒ le brouillon part comme avant', r);
  });
  const job = (o) => Object.assign({ id: '9101', uid: U, num: '41', draftId: '88001', titre: 'Basket inventée', prix: 60, nPhotos: 1, urls: PH, corpsCV: JSON.stringify({ draft: Object.assign({}, CORPS.draft, { id: 88001, assigned_photos: [{ id: 501, orientation: 0 }] }), parcel: null, upload_session_id: 't' }), corps: '{}', description: 'x', sauve: { price: 60 }, tRes: Date.now(), chemin: 'requetes', du: Date.now() - 1000 }, o);
  const enAttente = (o) => ({ lignes: Object.assign({ main: {}, coffre_111_9101: coffre({ etat: 'brouillon-range', supprime: true, supprimeLe: iso(Date.now() - H), draftId: '88001' }) }, o.lignes), vinted: vinted(o), store: Object.assign({ vrmRepubAttente: { 9101: job(o.job) } }, o.store) });
  await essai('R5', async () => {
    let f = fond(enAttente({})); f.ctx.getStoredAccounts = async (o) => (o && o.ouNull ? null : []);
    await f.ctx.miseEnLigneTick();
    let a = (f.store.vrmRepubAttente || {})['9101'];
    dit(!!a && a.du > Date.now() && !ecritures(f).length && !(f.store.vrmRepubFins || {})['9101'], 'R5 comptes pas lus à cet instant ⇒ la mise en ligne est reportée, pas abandonnée', a);
    f = fond(enAttente({ job: { owner: 'vendeur-a' } }));
    await f.ctx.miseEnLigneTick(); a = (f.store.vrmRepubAttente || {})['9101'];
    dit(!!a && !a.enCoursLe && a.du > Date.now() && !a.essais && !ecritures(f).length, 'R5 un AUTRE vendeur VRM est connecté ⇒ elle attend le sien, sans user d’essai', a);
  });
  await essai('R6', async () => {
    const fin = Date.now() + 30 * 60000;
    const f = fond(enAttente({})); f.ctx.lireFreinRepub = async () => ({ jusqua: fin, restreint: false, status: 400 });
    await f.ctx.miseEnLigneTick(); const a = (f.store.vrmRepubAttente || {})['9101'];
    dit(!!a && a.du > fin && a.du < fin + 6 * 60000 && !a.essais && !ecritures(f).length, 'R6 un AUTRE article refusé (frein 30 min) ⇒ celle-ci repart seule à la fin du frein', a && { du: a.du - fin, essais: a.essais });
  });
  await essai('R7', async () => {
    const at = { v: 1, uid: U, ids: ['9101', '9102'], i: 1, espacement: { mode: 'fixe', min: 5, max: 5 }, etat: 'cours', prochain: Date.now() + H, lanceLe: 1, paires: { 9101: { etape: 'planifiee', at: 1 } }, options: {} };
    const f = fond(enAttente({ store: { vrmAtelierRepub: at }, nouvelle: () => ({ status: 200, body: { item: { id: 88001, is_draft: false, is_hidden: true } } }) }));
    await f.ctx.atelierApresMiseEnLigne({ id: '9101', uid: U, titre: 'x' }, { accepte: true, etape: 'verification', nouvelId: '88001' });
    const a = f.store.vrmAtelierRepub;
    dit(a && a.etat === 'cours' && a.paires['9101'].etape === 'fait' && !a.paires['9101'].cachee && a.dernier && a.dernier.nouvelId === '88001', 'R7 « Vinted vérifie » : publiée, la série continue (relue avant la suivante)', a && { etat: a.etat, p: a.paires['9101'] });
  });
  await essai('R8', async () => {
    const jv = (o) => ({ 9101: Object.assign({ id: '9101', uid: U, nouvelId: '88001', draftId: '88001', n: 5, depuis: Date.now() - H, du: Date.now() - 1 }, o) });
    const L = () => ({ main: {}, coffre_111_9101: coffre({ etat: 'verification', supprime: true, supprimeLe: iso(), draftId: '88001', nouvelId: '88001' }) });
    let f = fond({ lignes: L(), store: { vrmRepubVerif: jv() }, vinted: vinted() }); f.ctx.annonceParId = async () => 'verification'; f.ctx.gardeLecture = async () => null;
    await f.ctx.suiviVerifTick(); let s = (f.store.vrmRepubVerif || {})['9101'];
    dit(!!s && s.du - Date.now() > H, 'R8 après 6 lectures, la relecture continue (espacée) : « VRM la relit seul » est vrai', s);
    f = fond({ lignes: L(), store: { vrmRepubVerif: jv({ n: 1, brouillons: 1 }) }, vinted: vinted() }); f.ctx.annonceParId = async () => 'brouillon'; f.ctx.gardeLecture = async () => null;
    await f.ctx.suiviVerifTick();
    dit(vbDe(f).etat === 'a-publier' && f.ctx.etatRepub(vbDe(f)).geste === 'reprendre' && !(f.store.vrmRepubVerif || {})['9101'], 'R8 redevenue brouillon (relu deux fois) ⇒ « à publier », « Reprendre » revient', vbDe(f));
    f = fond({ lignes: L(), store: { vrmRepubVerif: jv({ depuis: Date.now() - 49 * H }) }, vinted: vinted() }); f.ctx.annonceParId = async () => 'masquee'; f.ctx.gardeLecture = async () => null;
    await f.ctx.suiviVerifTick(); const r = await f.ctx.reprendreRepub({ uid: U, id: '9101', confirme: true });
    dit(vbDe(f).verifFinie === 'masquee' && r && !/relit seul/.test(r.raison), 'R8 48 h masquée ⇒ dit, plus aucune promesse de relecture', r);
  });

  console.log('P · programmée');
  await essai('P', async () => {
    const G = (f) => f.ctx;
    const prog = { id: 'p1', uid: U, compte: 'c', action: 'recreer', ids: ['1001', '1002', '1003'], at: Date.now() - 1000, creeAt: 1, majAt: 1, reglages: {}, etat: 'partie', partieAt: Date.now(), appareil: 'x', raisons: [], vu: false };
    const L = () => ({ main: { vinted_annonce_numeros: {} }, vrm_repub_programme: { v: 1, programmes: { [U]: prog } }, harvest_111_listings: { capturedAt: iso(), payload: { items: ['1001', '1002', '1003'].map((id) => ({ id: Number(id), title: 'A' + id, price: { amount: '20.0', currency_code: 'EUR' } })) } } });
    let f = fond({ lignes: L(), vinted: vinted() }), n = 0, limite = 1;
    const cmd = async (m) => { n++; return n > limite ? { accepte: false, code: 'plafond-bordereaux', attendreMs: 20 * 60000, raison: 'heure pleine' } : { accepte: true, etape: 'attente' }; };
    G(f).executerCommande = cmd;
    let r = await G(f).executerProgrammeRepub(prog);
    let e = (f.store.vrmProgVerif || {}).p1;
    dit(r.etat === 'reportee' && e && e.restants.join() === '1002,1003' && e.reprise && e.reprise.at > Date.now() + 19 * 60000 && f.lignes.vrm_repub_programme.programmes[U].etat === 'partie', 'P1 heure pleine ⇒ le reste attend son heure, la série n’est pas « finie »', { r, e: e && e.restants });
    if (e) { e.reprise.at = Date.now() - 1; limite = 99; await G(f).progVerifTick(Date.now()); }
    dit(f.lignes.vrm_repub_programme.programmes[U].etat === 'finie' && !(f.store.vrmProgVerif || {}).p1 && n === 4, 'P2 à l’heure dite, la suite repart seule, puis « finie »', { n, p: f.lignes.vrm_repub_programme.programmes[U].etat });
    f = fond({ lignes: L(), vinted: vinted() }); n = 0; G(f).executerCommande = async () => (++n === 1 ? { accepte: true, etape: 'attente' } : { accepte: false, code: 'verification', raison: 'captcha' });
    r = await G(f).executerProgrammeRepub(prog); const p = f.lignes.vrm_repub_programme.programmes[U];
    dit(p.etat === 'pas-partie' && p.ids.join() === '1002,1003' && p.raisons.some((x) => x.cle === 'partielle' && x.detail === '1/3'), 'P3 un captcha en route ⇒ « 1 sur 3 », la raison, et les annonces qui restent', p);
  });

  console.log('M · vendue ailleurs');
  const RA = await import(pathToFileURL(path.join(R, 'src/reglesAuto.js')).href), BS = await import(pathToFileURL(path.join(R, 'src/bilanSynchronisation.js')).href), OG = await import(pathToFileURL(path.join(R, 'src/offresGarde.js')).href);
  await essai('M', async () => {
    const data = (o = {}) => ({ manques: [], completes: [], numeros: Object.assign({ 1000001: { numero: '12' } }, o.numeros), ventes: o.ventes || [{ id: 'e1', numero: '12', plateforme: 'eBay', engagee: true }], annonces: [{ id: '1000001', numero: '12', plateforme: 'Vinted', compte: U, active: false, masquee: true }] });
    const liste = (d, x = {}) => RA.listeMasquerAilleurs(d, BS.articlesVendusAilleurs(d), Date.now(), Object.assign({ calculer: BS.articlesVendusAilleurs }, x));
    const dr = { capturedAt: iso(), items: [{ id: 1000001, is_hidden: true, is_closed: false, is_draft: false }] }, reg = { 1000001: { uid: U, etat: 'masquee' } };
    const f = fond({ lignes: { main: {} }, vinted: vinted() });
    const plan = (l, r = reg) => f.ctx.masquerAFaire({ liste: l, dressing: dr, registre: r, uid: U, maintenant: Date.now() });
    const l1 = liste(data());
    dit(l1.items.length === 1 && l1.complet === true && plan(l1).demasquer.length === 0 && plan(l1).masquer.length === 0, 'M1 masquée parce que vendue sur eBay, dressing relu ⇒ elle reste masquée', { l1, p: plan(l1) });
    dit(plan(liste(data({ ventes: [] }))).demasquer.join() === '1000001', 'M2 vente annulée (liste complète) ⇒ remise en vue');
    const l3 = liste(data({ numeros: { 1000009: { numero: '12' } } }));
    dit(l3.complet === false && plan(l3).demasquer.length === 0, 'M3 le N° devenu ambigu ⇒ pas su : jamais remise en vente', l3);
    dit(liste(data(), { calculer: null }).complet === false, 'M3 sans le calcul des masquées ⇒ liste incomplète (rien démasqué)');
    dit(!OG.gardeOffres(data(), BS.articlesVendusAilleurs(data())).items.includes('1000001'), 'M4 la garde des offres ne prend pas une masquée pour une vendue');
    const app = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');
    dit(/for \(const it of listings\.masquees \|\| \[\]\)[\s\S]{0,900}masquee: true/.test(app) && /calculer: articlesVendusAilleurs/.test(app), 'M5 l’app donne ses annonces masquées au calcul');
    const il = Date.now() - 2 * H, vieux = Date.now() - 25 * H, vide = liste(data({ ventes: [] }));
    dit(plan(vide, { 1000001: { uid: U, etat: 'refuse', voulu: false, at: vieux } }).demasquer.length === 1 && plan(vide, { 1000001: { uid: U, etat: 'masquee', repriseRateeAt: il } }).demasquer.length === 0, 'M6 « remettre en vue » refusé ⇒ retenté après 24 h, pas avant');
    const fm = fond({ lignes: { main: { vinted_masquer_ailleurs: vide }, harvest_111_listings: { capturedAt: iso(), payload: { items: dr.items } }, vinted_masquees_vrm: { items: { 1000001: { uid: U, etat: 'masquee', num: '12' } } } }, vinted: vinted() });
    fm.ctx.gardeStricte = async () => null; fm.ctx.interfaceVinted = async () => ({ ok: false, status: 500 });
    const rm = await fm.ctx.masquerAilleursTickUn(); const it = ((fm.lignes.vinted_masquees_vrm || {}).items || {})['1000001'] || {};
    dit(rm && rm.refuse === '1000001' && it.etat === 'masquee' && it.repriseRateeAt > 0, 'M7 le refus garde l’annonce « masquée par VRM » (sinon plus jamais d’essai)', { rm, it });
    const lbc = { items: { 7654321: { id: '7654321', status: 'active', account: 'aaaaaaaa-1111' } } };
    const lignesL = (items) => ({ main: { vrm_retirer_partout: { v: 1, at: Date.now(), complet: true, items }, vrm_retirer_partout_reglage: { leboncoin: true } }, lbc_listings: lbc, vrm_retraits_partout: { v: 1, items: { 'leboncoin:7654321': { site: 'leboncoin', id: '7654321', etat: 'retiree', retireeLe: Date.now() - 3 * H, depuis: Date.now() - 4 * H } } } });
    let fl = fond({ lignes: lignesL([]), vinted: vinted() }); await fl.ctx.retirerPartoutTickUn();
    dit(!((fl.lignes.vrm_retraits_partout || {}).items || {})['leboncoin:7654321'], 'M8 Leboncoin réactivée à la main ⇒ elle sort du registre (une revente la remettra en pause)', (fl.lignes.vrm_retraits_partout || {}).items);
    fl = fond({ lignes: lignesL([{ site: 'leboncoin', id: '7654321', num: '12', enLigne: true, venduSur: 'Vinted' }]), vinted: vinted() }); await fl.ctx.retirerPartoutTickUn();
    dit((((fl.lignes.vrm_retraits_partout || {}).items || {})['leboncoin:7654321'] || {}).etat === 'attente', 'M8 encore vendue ailleurs et en ligne ⇒ « à faire », jamais « retirée »', (fl.lignes.vrm_retraits_partout || {}).items);
    dit(fl.ctx.rpEtatSite({ item: { site: 'leboncoin', id: '7', enLigne: true, lu: Date.now() }, registre: { 'leboncoin:7': { etat: 'retiree', retireeLe: Date.now() - 3 * H } } }) === 'attente', 'M8 l’écran ne la dit plus « retirée »');
  });

  console.log('B · baisse par règle');
  await essai('B', async () => {
    const it = (prix, id = 5001) => ({ id, title: 'x', price: { amount: String(prix), currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor((Date.now() - 30 * J) / 1000), photo: { high_resolution: { timestamp: Math.floor((Date.now() - 30 * J) / 1000) } } });
    const L = (prix, regle) => ({ main: { vinted_annonce_numeros: {}, vinted_baisse_regle: { comptes: { [U]: { actif: true, pct: 10, jours: 14 } } }, ...(regle ? { vrm_regle_prix: regle } : {}) }, harvest_111_listings: { capturedAt: iso(), payload: { items: [it(prix)] } } });
    const cmds = (f) => Object.keys(f.lignes).filter((k) => /^cmd_prix_/.test(k)).map((k) => f.lignes[k]);
    const f0 = fond({ lignes: { main: {} }, vinted: vinted() }); f0.ctx.sansPrixMini = f0.ctx.sansPrixMini;
    const regles = [{ actif: true, pct: 60 }, { on: true, pct: 60 }, { v: 1, actif: true, pct: 60 }]; let regle = null;
    for (const x of regles) { const p = f0.ctx.plancherBaisse({}, { prixC: 5000, regle: x }); if (p && p.c > 0 && p.c < 4500) { regle = x; break; } }
    dit(!!regle, 'B0 la règle générale du banc est lue par la vraie règle', regle);
    let f = fond({ lignes: L(50, regle), vinted: vinted() }); f.ctx.porteDiscretion = async () => null;
    let r = await f.ctx.regleBaisseTickUn();
    dit(cmds(f).length === 1 && cmds(f)[0].prix === 45, 'B1 sans fiche (9,99 €), SA règle générale suffit : la baisse est rangée', { r, c: cmds(f).length });
    const g = await f.ctx.plancherPourGarde('vinted', '5001', '', 5000);
    dit(g && g.c > 0, 'B1 la garde du prix connaît le même plancher', g);
    f = fond({ lignes: L(50, null), vinted: vinted() }); f.ctx.porteDiscretion = async () => null; await f.ctx.regleBaisseTickUn();
    const b = ((f.store.vrmRegleBaisseBilan || {})[U] || {}).raisons || {};
    dit(!cmds(f).length && b['sans-plancher'] === 1, 'B2 ni prix mini ni règle générale ⇒ rien, et la raison est rangée', b);
    f = fond({ lignes: L(45, regle), store: { vrmPrixVus: { 'vinted:5001': { c: 5000, at: 0, vu: Date.now() - J } } }, vinted: vinted() }); f.ctx.porteDiscretion = async () => null; r = await f.ctx.regleBaisseTickUn();
    dit(!cmds(f).length, 'B3 il vient de passer de 50 à 45 € lui-même ⇒ pas rebaissée le jour même', { r });
    const i = f.ctx.prixAttIssue('vinted', { accepte: false, code: 'tour', rienParti: true, attendreMs: 60000 }, 4500);
    dit(i && i.etat === 'attendre' && i.attendreMs === 60000, 'B4 un autre compte de l’ordinateur a le tour ⇒ la commande attend, jamais « refusée »', i);
  });

  console.log('V · deux vendeurs');
  await essai('V', async () => {
    const f = fond({ lignes: { main: {} }, store: { vrmSession: session('vend-a') }, vinted: vinted() }), c = f.ctx;
    c.VRM_SESSION = undefined;
    await c.noterAccordJetons('oui'); await c.noterChoixCompte('222', 'non', 'x'); await c.journalCapte('vinted', U, 'ventes', [{ id: '901' }]); f.store.vrmRobotJournal = [{ id: 'j1', at: Date.now(), k: 'auto', p: 'vinted', c: U, v: {} }];
    const j0 = (f.store.vrmRobotJournal || []).length;
    dit((await c.accordJetons()) === 'oui' && (await c.choixCompte('222')) === 'non', 'V0 A : ses choix valent pour lui');
    await c.saveSession(null); await c.saveSession(session('vend-b'));
    dit((await c.accordJetons()) === null, 'V1 B n’hérite pas de l’accord des jetons de A : la question se pose', await c.accordJetons());
    dit((await c.choixCompte('222')) === null && !(await c.compteRefuse('222')), 'V2 « ignorer ce compte » de A n’éteint pas la captation de B');
    delete f.lignes[Object.keys(f.lignes).find((k) => /^capte_journal_/.test(k))];
    await c.journalCapte('vinted', '222', 'ventes', [{ id: '902' }]);
    const lj = f.lignes[Object.keys(f.lignes).find((k) => /^capte_journal_/.test(k))];
    dit(lj && lj.e.length === 1 && lj.e[0].id === '902' && !('o' in lj.e[0]), 'V3 seules SES captations partent dans SA base', lj && lj.e);
    dit(j0 > 0 && !(f.store.vrmRobotJournal || []).length, 'V4 le journal du robot de A n’est pas celui de B', f.store.vrmRobotJournal);
    await c.saveSession(session('vend-a'));
    dit((await c.accordJetons()) === 'oui' && (await c.choixCompte('222')) === 'non' && (f.store.vrmRobotJournal || []).length === j0, 'V5 A revient : ses choix et son journal aussi');
    f.store.vrmFileReseau = [{ id: 'r1', uid: U, method: 'POST', endpoint: '/x', body: null, sorte: 'message', at: Date.now(), exp: Date.now() + J, essais: 0, owner: 'vend-b' }];
    let appels = 0; c.executerPourApp = async () => { appels++; return { ok: false, error: 'compte introuvable' }; };
    await c.viderFileReseau();
    dit(appels === 0 && (f.store.vrmFileReseau || []).length === 1, 'V6 un geste gardé hors ligne par un autre vendeur attend SA session', { appels });
  });

  console.log('A · offre et IA');
  await essai('A', async () => {
    const memo = (sorte, r, compte = U) => ({ [`owner-banc|${sorte}|vinted|${compte}`]: { owner: 'owner-banc', pf: 'vinted', compte, at: Date.now() - 60000, r } });
    const muet = (req) => (req.mode === 'permis' ? { reseau: true } : null);
    const mk = (m) => { const f = fond({ lignes: { main: {} }, store: { vrmPermisGeste: m }, vrm: muet, vinted: vinted() }); f.ctx.accesBaseExt = async () => null; return f; };
    let f = mk({}); let p = await f.ctx.porteDiscretion(U, 'republier');
    dit(p && p.code === 'discretion' && p.attendreMs >= 60000 && /VRM ne répond pas/.test(p.error), 'A1 VRM muet un instant ⇒ le geste attend, jamais « Tu as tout arrêté »', p);
    f = mk(Object.assign(memo('republier', { ok: true, plan: 'extension' }), { ['owner-banc|negocier|vinted|' + U]: { owner: 'owner-banc', pf: 'vinted', compte: U, at: Date.now() - 1000, r: { ok: false, plan: 'extension', raison: 'negocier' } } }));
    p = await f.ctx.permisGeste('favori', 'vinted', { compte: U });
    dit(p.ok === true, 'A2 le refus normal de « négocier » ne coupe pas les gestes courants pendant une panne', p);
    f = mk(memo('clic', { ok: true, plan: 'extension' }, '')); p = await f.ctx.permisGeste('kops', 'vinted', {});
    dit(p.ok === false, 'A3 un oui pour un clic n’ouvre pas Kops pendant une panne', p);
    f = fond({ lignes: { main: {} }, vrm: (q) => (q.mode === 'permis' ? { status: 400, body: { ok: false, raison: 'demande' } } : null), vinted: vinted() }); f.ctx.accesBaseExt = async () => null;
    p = await f.ctx.permisGeste('clic', 'vinted', { compte: U });
    dit(p.ok === false && !/ne répond pas/.test(p.error), 'A4 un 400 n’est pas dit « VRM ne répond pas »', p.error);
    dit(f.ctx.causeRetour('offre') === 'offre' && f.ctx.causeRetour('quota') === 'quota' && f.ctx.causeRetour('permis-pas-su') === 'vrm', 'A5 la cause dit l’offre, le quota ou VRM');
    f = fond({ lignes: { main: {} }, store: { vrmAtelierRepub: { v: 1, uid: U, ids: ['9101', '9102'], i: 0, espacement: { mode: 'fixe', min: 5, max: 5 }, etat: 'cours', prochain: 0, lanceLe: 1, paires: {}, options: {} } }, vinted: vinted() });
    f.ctx.executerCommande = async () => ({ accepte: false, code: 'discretion', attendreMs: 90000, raison: 'VRM ne répond pas' });
    await f.ctx.atelierRepubTick(); const a = f.store.vrmAtelierRepub;
    dit(a.etat === 'cours' && a.i === 0 && !a.paires['9101'] && a.prochain > Date.now() + 80000, 'A6 rien parti, empêchement passager ⇒ la série attend et repart sur la même annonce', { e: a.etat, p: a.paires });
    const I = await import(pathToFileURL(path.join(R, 'api/_lib/ia-en-ligne.js')).href);
    const route = async (planDe) => { let st = 0, corps = null; const res = { setHeader() {}, status(s) { st = s; return this; }, json(x) { corps = x; return this; }, end(x) { if (x) corps = JSON.parse(x); return this; } };
      await I.routeIaEnLigne({ method: 'POST', headers: {} }, res, { action: 'chrome', sorte: 'annonce', article: '', generation: 'a'.repeat(24) }, { utilisateurDe: async () => ({ id: '00000000-0000-4000-8000-000000000001' }), lireAbonnement: async () => null, planDe, rpc: async () => ({ ok: false }) }); return { st, corps }; };
    const ess = await route(async () => ({ plan: 'pro', libre: false })), gr = await route(async () => ({ plan: 'gratuit', libre: false }));
    dit(ess.st === 200 && ess.corps && ess.corps.compte === false && gr.st === 403, 'A7 IA de Chrome : permise à un Pro en essai, sans crédit ; toujours fermée au Gratuit', { ess, gr: gr.st });
    f = fond({ lignes: { main: {} }, vinted: vinted() }); let nI = 0; f.ctx.raAppelEnLigne = async () => (++nI === 1 ? null : { ok: true, actif: true, branche: true, illimite: true });
    const v1 = await f.ctx.raEnLigneActive(); const rr = await f.ctx.raRediger({ plan: { type: 'question', action: null, langue: 'fr', question: 'Pourquoi ce prix ?' }, faits: {}, messages: [], pseudo: 'x', R: { profil: {} }, deja: [], auto: true, contexteTexte: '', regles: [], article: '' }).catch((e) => ({ raison: 'leve ' + e.message }));
    const T0 = Date.now, vD = f.ctx.Date; dit(v1 === false && ['ia_pas_su', 'ia_injoignable'].includes(rr.raison), 'A8 une lecture ratée de l’IA en ligne est « pas su » (le message reste à juger)', { v1, rr });
    void T0; void vD;
  });

  console.log('C · la nouvelle annonce, l’absence, les relances');
  await essai('C', async () => {
    const T = Date.now();
    let f = fond({ lignes: { main: {}, vrm_prix_ref: { v: 1, refs: { 'vinted:9101': 10000 } }, coffre_111_9101: coffre({ etat: 'brouillon-range', supprime: true, draftId: '88001' }) }, store: { vrmCycleEtat: { '111:i9101': { item: '9101', debut: T - 7 * J, faits: [0], origineC: 10000, parCycle: T - H }, '111:n41': { item: '9101', debut: T - 7 * J, faits: [0], origineC: 9000 } } }, vinted: vinted() });
    await f.ctx.majVersBrouillon(U, '9101', { etat: 'fait', draftId: '88001', nouvelId: '88001' });
    const ref = await f.ctx.prixReference('vinted:88001', 8500), e = f.store.vrmCycleEtat || {};
    dit(ref === 10000, 'C1 le plus haut prix vu suit la nouvelle annonce : le plancher ne descend pas', ref);
    dit(e['111:i88001'] && e['111:i88001'].origineC === 10000 && e['111:i88001'].faits.join() === '0' && e['111:i88001'].debut === T - 7 * J && !e['111:i9101'], 'C2 republiée PAR le cycle : ses étapes et son prix d’origine suivent', e);
    dit(e['111:n41'] && e['111:n41'].item === '88001' && !e['111:n41'].faits.length && e['111:n41'].origineC === 9000, 'C2 republiée à la main : nouveau départ, même prix d’origine', e['111:n41']);
    // absence
    const V = T - H, msg = (at, moi) => ({ entity_type: 'message', created_at_ts: Math.floor(at / 1000), entity: { user_id: moi ? 111 : 999, body: 'dispo ?' } });
    f = fond({ lignes: { main: { vrm_vacances_sejour: { du: '2026-12-22', au: '2099-01-05', texteAbsence: 'Absent, je réponds au retour.', repondre: true, parti: { at: V } } }, harvest_111_inbox: { payload: { conversations: [{ id: 81 }, { id: 82 }] } },
      ...Object.fromEntries([[81, T - 60000], [82, V - 60000]].map(([c, at]) => ['harvest_111_conv_' + c, { capturedAt: iso(), payload: { conversation: { id: c, opposite_user: { id: 999, login: 'a' }, transaction: { id: c, item_id: 7001 }, messages: [msg(at)] } } }])) }, vinted: vinted() });
    const g = []; f.ctx.garde = async () => null; f.ctx.secuGeste = async () => null; f.ctx.compterAction = async () => ({ ok: true, at: 1 }); f.ctx.interfaceVinted = async (a, q, d) => { g.push(String(d.conv)); return { ok: true }; };
    f.ctx.raFilFrais = async (u, a, conv) => f.ctx.filVintedRange(u, conv);
    for (let k = 0; k < 3; k++) await f.ctx.absenceTick(U);
    dit(g.join() === '81', 'C3 écrit pendant la nuit, ordinateur éteint : réponse d’absence au réveil ; la vieille question, non', g);
    // relance d'offre
    f = fond({ lignes: { main: {} }, vinted: vinted() }); f.ctx.gardePrixEcriture = async () => ({ ok: true, ticket: {} }); f.ctx.prixAnnonceVintedC = async () => 5000; f.ctx.negociationPermise = async () => true; f.ctx.messageApresRelance = async () => {};
    f.ctx.executerPourAppCoeur = async () => ({ ok: false, code: 'plafond', error: '50 actions cette heure' });
    let r = await f.ctx.envoyerRelanceUne(U, {}, { tx: '55', conv: '81', item: '7001', prix: 4500 }, 'auto', 'cle1');
    dit(r.pasParti === true && !((f.store.vrmRelancesOffres || {})[U] || {}).cle1, 'C4 heure pleine ⇒ la relance n’est pas partie : elle reviendra', { r, m: f.store.vrmRelancesOffres });
    f.ctx.executerPourAppCoeur = async () => ({ ok: false, status: 422, code: 'x' }); r = await f.ctx.envoyerRelanceUne(U, {}, { tx: '55', conv: '81', item: '7001', prix: 4500 }, 'auto', 'cle2');
    dit(r.ok === false && !r.pasParti && !!((f.store.vrmRelancesOffres || {})[U] || {}).cle2, 'C4 refusée PAR Vinted ⇒ notée, jamais relancée', r);
    dit(/if \(!estIdConv\(cid\) \|\| !\/\^\\d\{1,20\}\$\/\.test\(tx\) \|\| vus\.has\(cid\) \|\| vus\.has\('tx:' \+ tx\)\)/.test(SRC), 'C5 « offre pas payée » et « toujours dispo » voient les conversations nommées par uuid, une fois');
    // après-vente : deux ordinateurs, évaluation pas apprise
    const av = (o = {}) => { const x = fond({ lignes: Object.assign({ main: {} }, o.lignes), vinted: vinted() }), c = x.ctx; x.partis = [];
      c.bleamCompte = async () => ({ msgVente: { actif: true, textes: ['Merci'] }, eval5: { actif: true, textes: ['Top'] } }); c.ventesApresVente = async () => ({ ventes: [], litiges: new Set() });
      c.apresVenteAFaire = ({ memo }) => ({ memo: memo || { init: 1, tx: {} }, actions: o.actions.filter((a) => !((((memo || {}).tx || {})[a.tx] || {})[a.sorte])) });
      c.apresVenteChoisir = async (u, l) => ({ a: l[0], c0: { opp: '999' } }); c.membreExclu = async () => false; c.acheteurAEviter = async () => null; c.prudenceDe = async () => null;
      c.messageAcheteurGeste = async (u, a) => { x.partis.push(a.sorte + a.tx); return { ok: true }; }; const ev = c.evaluationGeste; c.evaluationGeste = async (...z) => { x.evals = (x.evals || 0) + 1; return ev(...z); }; return x; };
    const A1 = av({ actions: [{ sorte: 'vente', tx: '55', conv: '81' }] }); await A1.ctx.apresVenteTickUn();
    const A2 = av({ actions: [{ sorte: 'vente', tx: '55', conv: '81' }], lignes: JSON.parse(JSON.stringify(A1.lignes)) }); await A2.ctx.apresVenteTickUn();
    dit(A1.partis.length === 1 && A2.partis.length === 0, 'C6 deux ordinateurs, une vente ⇒ UN message après la vente', { un: A1.partis, deux: A2.partis });
    const A3 = av({ actions: [{ sorte: 'eval5', tx: '56', conv: '82' }, { sorte: 'vente', tx: '57', conv: '83' }] }); await A3.ctx.apresVenteTickUn();
    const reg = (Object.entries(A3.lignes).find(([k]) => /^vrm_relances_/.test(k)) || [])[1] || {};
    dit(!A3.evals && A3.partis.join() === 'vente57' && !((reg.envois || {})['56']), 'C7 évaluation jamais apprise ⇒ ni tentée ni notée « faite », et les autres messages partent', { e: A3.evals, p: A3.partis, reg });
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-v18-annonces : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
}
