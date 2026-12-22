#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-relances-regles — LES RÈGLES PRÉDÉFINIES DES RELANCES (19 déc., ext. 5.713.0)
//  node scripts/audit-relances-regles.cjs [--prouve] [--src <background.js>]
//
//  Julien (19 déc.) : « la relance pour une personne à qui on a fait une offre, ou dont l'offre a été acceptée, et qui n'a
//  pas acheté » · « un message après qu'on ait reçu l'argent » (pas de 2ᵉ merci quand SA facture automatique est partie)
//  · « quand il y a une vente finalisée, faire une évaluation » · « toujours disponible ? ».
//  R. la règle pure (src/relancesAcheteurs.js), sur des fils INVENTÉS à la forme MESURÉE (offer_message du vendeur,
//     offer_request_message de l'acheteur, transaction 1 / 230 / 500) ;
//  N. le réglage (src/reglagesAutoLigne.js) : chaque automatique s'allume sur SA confirmation et reçoit son heure ;
//  E. le VRAI background.js dans un vm (scripts/_fond-vm.cjs, fausse page vinted.fr) : la liste, l'envoi sur SON toucher
//     dans LA conversation, noté au registre AVANT, jamais deux fois, le plafond de l'heure, la facture, l'évaluation
//     apprise, l'automatique éteint par défaut, l'après-vente et la règle jamais en double ;
//  U. le panneau : l'écran des règles liste CHAQUE règle (case, délai, automatique, message), textes traduits.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const REGLE0 = path.join(RACINE, 'src', 'relancesAcheteurs.js');
const LIGNE0 = path.join(RACINE, 'src', 'reglagesAutoLigne.js');
const BADGE = path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js');
const UI = path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const BG0 = cheminSource();
const args = process.argv.slice(2);
// [où, avant, après] — 'R' règle (src ET sa copie dans background.js), 'B' le fond seul.
const MUTATIONS = {
  offreAchetee: ['R', "  if (Number(x.txStatus) !== 1) return fin(Number(x.txStatus) === 230", "  if (false) return fin(Number(x.txStatus) === 230"],
  offreArticle: ['R', "  if (x.article !== 'en_vente') return fin('article-' + String(x.article || 'pas_su'));\n  out.relu", "  out.relu"],
  offreVendue: ['R', "  if (x.vendue !== false) return fin(x.vendue === true ? 'vendue' : 'vente-pas-su');", ''],
  offreRelire: ['R', "  if (e.motif === 'offre' && !(Number(e.relu) >= e.depuis + sMs)) return res(false, 'relire');", ''],
  uneSeule: ['R', "    if (l.length) return res(false, 'deja');\n", ''],
  merciFacture: ['R', "    if (e.motif === 'merci' && e.facture !== false) return res(false, e.facture === true ? 'facture' : 'facture-pas-su');", ''],
  finProuvee: ['R', "  if (x.prouvee !== true) return Object.assign(out, { raison: 'pas-prouvee' });", ''],
  dispoAutre: ['R', "  if (!n || n.length > 120 || RL_DISPO_AUTRE.test(n)) return null;", "  if (!n) return null;"],
  autoPasse: ['R', "  if (RL_UNIQUES.includes(m)) { const a = R.allumeLe[m]; if (!(a > 0) || !(Number(ligne.depuis) >= a)) return false; }", ''],
  regleEteinte: ['R', "    if (!R.regles[e.motif]) return res(false, 'regle-eteinte');", ''],
  plafondHeure: ['B', "    if (!Number.isFinite(lu.heure) || lu.heure >= max) return", "    if (false) return"],
  noteAvant: ['B', "  if (!(await relanceNoter(uid, ligne.tx, ligne.motif, at, ligne.eligible.rang))) return { pasParti: true, code: 'ecriture'", "  if (false) return { pasParti: true, code: 'ecriture'"],
  // (le saut « déjà au registre » de l'après-vente est doublé par relanceNoter(…, 1) : E7c le tient, aucune mutation seule ne le fait rougir)
  factureApresVente: ['B', "if (fa.has(a.tx)) { await noterMemo('facture');", "if (false) { await noterMemo('facture');"],
  proCheminNu: ['B', 'data->comptes->"${u}"->>pro', 'data->comptes->${u}->>pro'],
  autoParRegle: ['B', "  const a = lu.lignes.find((x) => rlAutoPermis(x, R));", "  const a = lu.lignes.find((x) => x.eligible.ok);"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 400000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}
let BG = BG0, REGLE = REGLE0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [ou, a, b] = MUTATIONS[mut];
  const appliquer = (src, suffixe) => { let s = fs.readFileSync(src, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut + ' dans ' + src); process.exit(2); } s = s.replace(a, () => b); const out = path.join(path.dirname(src), `.mut-rr-${mut}-${process.pid}${suffixe}`); fs.writeFileSync(out, s); process.on('exit', () => { try { fs.unlinkSync(out); } catch (_) {} }); return out; };
  BG = appliquer(BG0, '.js');
  if (ou === 'R') REGLE = appliquer(REGLE0, '.mjs');
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 600) : '')); } };
const T0 = Date.now(), H = 3600000, J = 864e5, iso = (t) => new Date(t).toISOString();
const UID = '111', OPP = 555;
// La forme MESURÉE (19 déc.) — textes et identifiants inventés.
const ecrit = (de, body, at, id) => ({ id: id || Math.floor(at / 1000), entity_type: 'message', created_at_ts: iso(at), entity: { user_id: de, body } });
const offreVendeur = (prix, at, id, o = {}) => ({ id, entity_type: 'offer_message', created_at_ts: iso(at), entity: Object.assign({ user_id: Number(UID), current: true, price: { amount: String(prix) }, currency: 'EUR' }, o) });
const offreAcheteur = (prix, at, id, status, o = {}) => ({ id, entity_type: 'offer_request_message', created_at_ts: iso(at), entity: Object.assign({ user_id: OPP, current: true, status, status_title: status === 20 ? '- Offre acceptée' : status === 10 ? 'En attente' : 'Refusée', price: { amount: String(prix) }, offer_request_id: id + 1, transaction_id: 1 }, o) });
const fini = (at) => ({ entity_type: 'action_message', created_at_ts: iso(at), entity: { title: 'Commande finalisée', subtitle: 'L’acheteur a confirmé.' } });

async function regle() {
  const R = await import(pathToFileURL(REGLE).href + '?v=' + Math.random());
  console.log('\nC · une seule règle');
  const bloc = (s) => { const a = s.indexOf('// <relances-regle>'), b = s.indexOf('// </relances-regle>'); return a >= 0 && b > a ? s.slice(a, b) : null; };
  if (!mut) dit(bloc(fs.readFileSync(REGLE, 'utf8')) === bloc(fs.readFileSync(BG, 'utf8')), 'C1 <relances-regle> de background.js = src/relancesAcheteurs.js (audit-relances --recopie)');
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  dit(/relancesregles: '5\.713\.0'/.test(app), 'C2 capacité `relancesregles` à 5.713.0 dans EXT_CAPACITES');

  console.log('\nR · offre sans achat');
  const base = (o) => Object.assign({ msgs: [offreVendeur(40, T0 - 30 * H, 7001)], opp: OPP, moi: UID, txStatus: 1, cap: iso(T0 - H), vendue: false, article: 'en_vente' }, o);
  const el = (etat, envois, reglage) => R.rlEligible({ etat, reglage: reglage || {}, envois: envois || [], maintenant: T0 });
  let e = R.rlEtatOffre(base());
  dit(e.motif === 'offre' && e.sorte === 'vendeur' && e.cle === 'm7001' && e.prix === 40 && el(e).ok, 'R1a SON offre (offer_message courant), transaction 1, article en vente, relu après 24 h ⇒ à relancer', JSON.stringify([e, el(e)]));
  dit(el(R.rlEtatOffre(base({ msgs: [offreVendeur(40, T0 - 10 * H, 7001)] }))).raison === 'trop-tot', 'R1b avant 12 h (défaut, 21 déc.) ⇒ pas encore');
  dit(el(R.rlEtatOffre(base({ msgs: [offreVendeur(40, T0 - 20 * H, 7001)] })), [], { delais: { offre: 18 } }).ok && el(R.rlEtatOffre(base({ msgs: [offreVendeur(40, T0 - 20 * H, 7001)] })), [], { delais: { offre: 24 } }).raison === 'trop-tot', 'R1c le délai se règle (18 h / 24 h)');
  dit(el(R.rlEtatOffre(base({ cap: iso(T0 - 20 * H) }))).raison === 'relire', 'R1d la conversation lue AVANT la fin du délai ⇒ « pas acheté » pas prouvé : elle attend la relecture');
  e = R.rlEtatOffre(base({ msgs: [offreAcheteur(35, T0 - 30 * H, 7101, 20, { status_updated_at_ts: Math.floor((T0 - 28 * H) / 1000) })] }));
  dit(e.motif === 'offre' && e.sorte === 'acceptee' && el(e).ok, 'R1e l’offre de l’acheteur ACCEPTÉE, pas achetée ⇒ à relancer', JSON.stringify(e));
  for (const [o, nom, rais] of [[{ txStatus: 230 }, 'payée (230)', 'achetee'], [{ txStatus: 500 }, 'close (500)', 'transaction-500'], [{ txStatus: null }, 'transaction pas sue', 'transaction-pas-su'], [{ vendue: true }, 'vente prouvée', 'vendue'], [{ vendue: null }, 'vente pas sue', 'vente-pas-su'], [{ article: 'reservee' }, 'réservée', 'article-reservee'], [{ article: 'vendue' }, 'vendue (dressing)', 'article-vendue'], [{ article: 'pas_su' }, 'dressing pas su', 'article-pas_su'],
    [{ msgs: [offreAcheteur(30, T0 - 30 * H, 7201, 10)] }, 'offre de l’acheteur EN ATTENTE', 'offre-acheteur'], [{ msgs: [offreAcheteur(30, T0 - 30 * H, 7201, 30)] }, 'offre refusée (la relance des offres)', 'offre-acheteur'], [{ msgs: [offreVendeur(40, T0 - 30 * H, 7001, { current: false })] }, 'offre plus courante', 'plus-courante'],
    [{ msgs: [offreVendeur(40, T0 - 30 * H, 7001), ecrit(Number(UID), 'Je peux faire un geste', T0 - 20 * H)] }, 'il a déjà écrit après', 'deja-ecrit'], [{ msgs: [offreVendeur(40, T0 - 30 * H, 7001), ecrit(OPP, 'La paire est abîmée, remboursement', T0 - 20 * H)] }, 'mots de litige', 'litige'], [{ msgs: [] }, 'aucune offre', 'sans-offre'], [{ msgs: null }, 'fil pas lu', 'pas-lu']]) {
    const x = R.rlEtatOffre(base(o));
    dit(x.motif === null && x.raison === rais && !el(x).ok, `R1f ${nom} ⇒ jamais (${rais})`, JSON.stringify(x));
  }
  e = R.rlEtatOffre(base());
  dit(el(e, [T0 - H]).raison === 'deja' && el(e, [T0 - H], { deuxieme: true }).raison === 'deja', 'R1g une seule relance par offre, même si la 2ᵉ est permise ailleurs');
  dit(el(e, [], { regles: { offre: false } }).raison === 'regle-eteinte', 'R1h sa case décochée ⇒ rien');

  console.log('\nR · merci et évaluation');
  const vf = (o) => R.rlEtatFin(Object.assign({ statut: "Commande finalisée - l'acheteur a validé la commande", txStatus: 450, prouvee: true, msgs: [fini(T0 - 5 * H)], opp: OPP }, o));
  e = vf();
  dit(e.fini && e.depuis === T0 - 5 * H && e.preuve === 'fil', 'R2a vente PROUVÉE et finalisée (450) ⇒ finie, datée par le fil', JSON.stringify(e));
  dit(!vf({ prouvee: false }).fini && !vf({ prouvee: null }).fini, 'R2b vente pas prouvée / pas sue ⇒ jamais');
  for (const [st, nom] of [['Remboursement effectué', 'remboursée'], ['Commande annulée', 'annulée'], ['Retour initié', 'retour']]) dit(vf({ statut: st, txStatus: 450 }).litige && !vf({ statut: st, txStatus: 450 }).fini, `R2c ${nom} ⇒ jamais`);
  dit(vf({ litige: true }).litige && vf({ txStatus: 440, statut: 'Commande livrée !' }).litige, 'R2d litige ouvert / transaction 440 ⇒ jamais');
  dit(!vf({ txStatus: 230, statut: 'Commande livrée !' }).fini, 'R2e livrée pas finalisée ⇒ pas encore');
  const mr = (facture, envois, reglage) => el({ motif: 'merci', depuis: T0 - 5 * H, facture }, envois, Object.assign({ regles: { merci: true } }, reglage || {}));
  dit(mr(false).ok && mr(true).raison === 'facture' && mr(null).raison === 'facture-pas-su', 'R2f merci : jamais si SA facture est partie pour CETTE vente ; facture pas sue ⇒ jamais');
  dit(mr(false, [], { regles: {} }).raison === 'regle-eteinte', 'R2g merci et évaluation : ÉTEINTS par défaut');
  dit(el({ motif: 'avis', depuis: T0 - 5 * H }, [], { regles: { avis: true } }).ok && el({ motif: 'avis', depuis: T0 - 5 * H }, [T0], { regles: { avis: true } }).raison === 'deja', 'R2h évaluation : une par vente, jamais deux');
  dit(R.rlComptePro(true) === true && R.rlComptePro('false') === false && R.rlComptePro(undefined) === null, 'R2i compte pro : lu (true / false), sinon pas su (null)');

  console.log('\nR · toujours disponible ?');
  for (const [t, lg] of [['Bonjour, toujours dispo ?', 'fr'], ['Est-elle encore disponible ?', 'fr'], ['Hi! Is it still available?', 'en'], ['Hola, ¿sigue disponible?', 'es'], ['Ciao, è ancora disponibile?', 'it'], ['Hallo, noch verfügbar?', 'de']]) dit(R.rlEstDispo(t) === lg, `R3a « ${t} » ⇒ reconnue (${lg})`, R.rlEstDispo(t));
  for (const t of ['Toujours dispo ? dernier prix ?', 'Dispo en 42 ?', 'Elle taille grand ?', 'Is it available in size 10?', 'Je suis disponible demain pour un échange', 'Bonjour', 'Toujours dispo ? Vous pouvez faire un lot avec la veste ?']) dit(R.rlEstDispo(t) === null, `R3b « ${t} » ⇒ PAS reconnue (une autre question attend SA réponse)`, R.rlEstDispo(t));
  const bd = (o) => R.rlEtatDispo(Object.assign({ msgs: [ecrit(OPP, 'Toujours dispo ?', T0 - H)], opp: OPP, moi: UID, txStatus: 1, article: 'en_vente' }, o));
  dit(bd().motif === 'dispo' && el(bd(), [], { regles: { dispo: true } }).ok, 'R3c question de l’acheteur, article PROUVÉ en ligne ⇒ réponse prête');
  for (const [o, nom] of [[{ article: 'reservee' }, 'réservée'], [{ article: 'pas_su' }, 'dressing pas su'], [{ txStatus: 230 }, 'déjà achetée'], [{ msgs: [ecrit(OPP, 'Toujours dispo ?', T0 - 2 * H), ecrit(Number(UID), 'Oui !', T0 - H)] }, 'déjà répondu']]) dit(bd(o).motif === null, `R3d ${nom} ⇒ jamais`, JSON.stringify(bd(o)));
  dit(el(bd(), [], {}).raison === 'regle-eteinte', 'R3e réponse automatique aux questions : ÉTEINTE par défaut');

  console.log('\nR · automatique, messages');
  const ligne = { motif: 'offre', depuis: T0 - 30 * H, eligible: { ok: true } };
  dit(!R.rlAutoPermis(ligne, {}), 'R4a automatique ÉTEINT par défaut');
  dit(!R.rlAutoPermis(ligne, { auto: { offre: true }, allumeLe: { offre: T0 - H } }) && R.rlAutoPermis(ligne, { auto: { offre: true }, allumeLe: { offre: T0 - 40 * H } }), 'R4b l’automatique ne part jamais pour une offre d’AVANT son allumage');
  dit(R.rlAutoPermis({ motif: 'livre', depuis: T0 - 3 * J, eligible: { ok: true } }, { actif: true }), 'R4c l’ancien « automatique » vaut toujours pour livrée / point relais');
  const t = R.rlTexte({ modeles: {}, motif: 'offre', langue: 'fr', vars: { pseudo: 'acheteur_x', article: 'Paire test' }, derniere: 0, hasard: () => 0 });
  dit(/toujours valable/.test(t.texte) && /exp[ée]die rapidement/.test(t.texte) && /acheteur_x/.test(t.texte), 'R5a le message de l’offre : poli, « toujours valable », « j’expédie rapidement »', t.texte);
  const manque = [];
  for (const m of ['offre', 'merci', 'avis', 'dispo']) for (const lg of R.RL_LANGUES) if (!((R.RL_MODELES_DEFAUT[m] || {})[lg] || []).length || (R.RL_MODELES_DEFAUT[m][lg].length < 2 && m !== 'avis')) manque.push(m + ':' + lg);
  dit(!manque.length, 'R5b chaque règle a ses versions dans les 5 langues', manque.join(','));
  const vs = new Set(); let prec = 0, rep = 0;
  for (let i = 0; i < 20; i++) { const x = R.rlTexte({ modeles: {}, motif: 'merci', langue: 'en', vars: { pseudo: 'p' }, derniere: prec, hasard: () => (i * 7 % 10) / 10 }); vs.add(x.n); if (x.n === prec) rep++; prec = x.n; }
  dit(vs.size >= 2 && rep === 0, 'R5c versions au hasard, jamais deux fois la même de suite');
}

async function reglage() {
  console.log('\nN · le réglage (une source, confirmation)');
  const src = fs.readFileSync(LIGNE0, 'utf8');
  const a = src.indexOf('// <reglages-auto-ligne>'), b = src.indexOf('// </reglages-auto-ligne>');
  const ctx = {}; new Function('ctx', src.slice(a, b) + '\nctx.n = reglageAutoNormalise; ctx.de = bleamDe;')(ctx);
  const dem = (valeur) => ({ uid: UID, section: 'relances', valeur });
  const sans = ctx.n('vinted_bleam', dem({ regles: { merci: true }, auto: { merci: true } }), null, false, T0);
  dit(sans.ok === false && sans.code === 'confirmation', 'N1 allumer l’automatique d’une règle sans SA confirmation ⇒ rien ne change');
  const avec = ctx.n('vinted_bleam', dem({ regles: { merci: true }, auto: { merci: true } }), null, true, T0);
  const v = avec.ok && avec.valeur.comptes[UID].relances;
  dit(v && v.auto.merci === true && v.allumeLe.merci === T0 && v.regles.offre === true && v.regles.avis === false && v.delais.offre === 12, 'N2 confirmé ⇒ allumé, heure d’allumage posée ; défauts : offre proposée, 12 h, merci / évaluation éteints', JSON.stringify(v));
  const coche = ctx.n('vinted_bleam', dem({ regles: { merci: true, avis: true } }), null, false, T0);
  dit(coche.ok === true, 'N3 cocher une règle (proposée sur SON toucher) ne demande pas de confirmation');
}

// ── E · le vrai fond
const txnRow = (status, status_title, item_id) => ({ capturedAt: iso(T0), payload: { transaction: { id: 1, status, status_title, item_id } } });
const vente = (tx, o = {}) => Object.assign({ transaction_id: Number(tx), conversation_id: Number('9' + tx), status: "Commande finalisée - l'acheteur a validé la commande", transaction_user_status: 'completed', date: iso(T0 - 3 * J), title: 'Paire ' + tx, price: { amount: '50.0' } }, o);
const conv = (cid, tx, item, msgs, txs = 1) => ({ capturedAt: iso(T0 - H), payload: { conversation: { id: cid, opposite_user: { id: OPP, login: 'acheteur_' + cid }, transaction: { id: tx, status: txs, item_id: item, is_completed: false }, messages: msgs } } });
const annonce = (id, o = {}) => Object.assign({ id, title: 'Paire ' + id, price: { amount: '60.0' } }, o);
function monde({ ventes = [], txn = {}, convs = {}, items = [], main = {}, lignes: plus = {}, store = {} } = {}) {
  const lignes = Object.assign({ main: Object.assign({}, main), [`harvest_${UID}_orders_sold`]: { capturedAt: iso(T0 - 60000), nItems: ventes.length, payload: { my_orders: ventes } },
    [`harvest_${UID}_listings`]: { capturedAt: iso(T0 - 30 * 60000), nItems: items.length, payload: { items } } }, plus);
  for (const [tx, d] of Object.entries(txn)) lignes[`harvest_${UID}_txn_${tx}`] = d;
  for (const [cid, d] of Object.entries(convs)) lignes[`harvest_${UID}_conv_${cid}`] = d;
  store.vrmCloisonne = true;
  const f = faireFond({ src: BG, lignes, store, connecte: UID, vinted: () => ({ status: 200, body: { code: 0 } }) });
  f.ctx.attendreEcriture = async () => ({ ok: true });
  f.ctx.porteDiscretion = async () => null;
  f.ctx.secuGeste = async () => null;
  return f;
}
const ecrits = (f) => f.j.vinted.filter((x) => String(x.methode || '').toUpperCase() !== 'GET');
const replies = (f, cid) => ecrits(f).filter((x) => new RegExp(`/conversations/${cid || '\\d+'}/replies$`).test(x.chemin));
const corps = (x) => { try { return JSON.parse(x.corps).reply.body; } catch (_) { return ''; } };
const sender = { tab: { id: 1, url: 'https://www.vinted.fr/inbox' } };
async function attendreLot(f) { for (let i = 0; i < 40; i++) { await f.ctx.relancesLotTick(); const l = (await f.ctx.chrome.storage.local.get('vrmRelancesLot')).vrmRelancesLot; if (!l || l.fin) return l; l.prochainAt = 0; await f.ctx.chrome.storage.local.set({ vrmRelancesLot: l }); } return null; }
const envoyer = async (f, items) => { const r = await f.ctx.relancesEnvoyerCarte({ items, confirme: true, langue: 'fr' }, sender); const l = await attendreLot(f); return { r, l }; };
const bleam = (relances, autres = {}) => ({ vinted_bleam: { v: 1, comptes: { [UID]: Object.assign({ relances }, autres) } } });

async function fond() {
  console.log('\nE · le vrai background.js');
  // E1 — l'offre sans achat.
  const convs = { 801: conv(801, 8001, 61, [offreVendeur(40, T0 - 30 * H, 7001)]), 802: conv(802, 8002, 62, [offreAcheteur(35, T0 - 30 * H, 7101, 20, { status_updated_at_ts: Math.floor((T0 - 28 * H) / 1000) })]), 803: conv(803, 8003, 63, [offreVendeur(40, T0 - 30 * H, 7301)]), 804: conv(804, 8004, 64, [offreVendeur(40, T0 - 30 * H, 7401)], 230), 805: conv(805, 8005, 65, [offreVendeur(40, T0 - 30 * H, 7501)]) };
  const items = [annonce(61), annonce(62), annonce(63, { is_reserved: true }), annonce(64)];
  const f = monde({ convs, items });
  const r = await f.ctx.relancesAcheteursCarte({ langue: 'fr' }, sender);
  const of = Object.fromEntries((r.lignes || []).filter((x) => x.motif === 'offre').map((x) => [x.conv, x]));
  dit(r.ok && of['801'] && of['801'].eligible.ok && of['802'] && of['802'].eligible.ok, 'E1a SON offre et l’offre acceptée, pas achetées, article en vente ⇒ « à relancer »', JSON.stringify(r).slice(0, 500));
  dit(!of['803'] && !of['804'] && !of['805'], 'E1b réservée, payée, ou absente du dressing (pas su) ⇒ jamais montrée', JSON.stringify(Object.keys(of)));
  dit(of['801'].texte && /toujours valable|tient toujours/.test(of['801'].texte) && /acheteur_801/.test(of['801'].texte), 'E1c le message poli est prêt, avec SON pseudo', of['801'].texte);
  dit(ecrits(f).length === 0, 'E1d lire la liste n’écrit rien chez Vinted');
  await envoyer(f, [{ tx: '8001', motif: 'offre' }, { tx: '8002', motif: 'offre' }]);
  dit(replies(f, 801).length === 1 && replies(f, 802).length === 1 && replies(f).length === 2, 'E1e son toucher confirmé ⇒ UN message dans CHAQUE conversation, par la page', JSON.stringify(replies(f).map((x) => x.chemin)));
  const reg = f.lignes[`vrm_relances_${UID}`];
  dit(reg && reg.envois['8001'] && reg.envois['8001'].offre.length === 1, 'E1f noté au registre (vrm_relances_{uid}), par la transaction de la conversation', JSON.stringify(reg && reg.envois));
  await envoyer(f, [{ tx: '8001', motif: 'offre' }]);
  dit(replies(f).length === 2, 'E1g rejoué ⇒ jamais deux fois');
  // E2 — le plafond de l'heure (sa cadence, 15 par défaut).
  const env15 = {}; for (let i = 0; i < 15; i++) env15[String(9000 + i)] = { offre: [T0 - 10 * 60000] };
  const p = monde({ convs: { 801: convs[801] }, items, lignes: { [`vrm_relances_${UID}`]: { v: 1, envois: env15 } } });
  const pl = await envoyer(p, [{ tx: '8001', motif: 'offre' }]);
  dit(replies(p).length === 0 && pl.l && pl.l.fin && pl.l.fin.raison === 'plafond', 'E2 15 relances dans l’heure ⇒ rien ne part, l’envoi s’arrête et le dit', JSON.stringify(pl.l));
  // E3 — le merci après l'argent reçu.
  const vts = [vente(901), vente(902), vente(903), vente(904, { status: 'Remboursement effectué' })];
  const txn = { 901: txnRow(450, 'Commande finalisée', 71), 902: txnRow(450, 'Commande finalisée', 72), 904: txnRow(450, 'Commande finalisée', 74) };
  const fils = { 9901: conv(9901, 901, 71, [fini(T0 - 5 * H), ecrit(OPP, 'Merci, tout est parfait', T0 - 6 * H)], 450), 9902: conv(9902, 902, 72, [fini(T0 - 5 * H)], 450), 9903: conv(9903, 903, 73, [fini(T0 - 5 * H)], 450) };
  const facture = { email_invoice_tx902: { envoi: { etat: 'envoyee', at: iso(T0 - 2 * J) }, status: 'sent' } };
  const g0 = monde({ ventes: vts, txn, convs: fils, lignes: facture });
  const r0 = await g0.ctx.relancesAcheteursCarte({}, sender);
  dit(r0.ok && !(r0.lignes || []).some((x) => x.motif === 'merci' || x.motif === 'avis'), 'E3a merci et évaluation ÉTEINTS par défaut ⇒ rien proposé');
  const g = monde({ ventes: vts, txn, convs: fils, lignes: facture, main: bleam({ regles: { merci: true, avis: true } }) });
  const rg = await g.ctx.relancesAcheteursCarte({}, sender);
  const mer = Object.fromEntries((rg.lignes || []).filter((x) => x.motif === 'merci').map((x) => [x.tx, x]));
  dit(mer['901'] && mer['901'].eligible.ok && mer['902'] && mer['902'].eligible.raison === 'facture' && !mer['903'] && !mer['904'], 'E3b merci : finalisée prouvée ⇒ prêt ; SA facture partie ⇒ pas de 2ᵉ merci ; pas prouvée / remboursée ⇒ jamais', JSON.stringify(Object.values(mer).map((x) => [x.tx, x.eligible.raison])));
  await envoyer(g, [{ tx: '901', motif: 'merci' }, { tx: '902', motif: 'merci' }]);
  dit(replies(g, 9901).length === 1 && replies(g, 9902).length === 0, 'E3c envoyé : un merci dans SA conversation, aucun là où la facture est partie', JSON.stringify(replies(g).map((x) => x.chemin)));
  // E3d — pro lu du profil rangé (`panel_comptes_etat`), uid entre guillemets dans le chemin JSON ; absent ⇒ pas su.
  const gp = monde({ ventes: vts, txn, convs: fils, lignes: Object.assign({ panel_comptes_etat: { comptes: { [UID]: { pro: true } } } }, facture), main: bleam({ regles: { merci: true } }) });
  const rp = await gp.ctx.relancesAcheteursCarte({}, sender);
  dit(rp.pro === true && rg.pro === null, 'E3d compte pro lu de VRM (profil rangé) ; rien rangé ⇒ « pas su », jamais deviné', JSON.stringify([rp.pro, rg.pro]));
  // E4 — l'évaluation : apprise ⇒ elle part par la page ; jamais apprise ⇒ rien, et c'est dit.
  await envoyer(g, [{ tx: '901', motif: 'avis' }]);
  const evKo = ecrits(g).filter((x) => /feedback/.test(x.chemin));
  const regG = g.lignes[`vrm_relances_${UID}`].envois['901'] || {};
  dit(evKo.length === 0 && !(regG.avis || []).length, 'E4a forme de l’évaluation jamais apprise ⇒ rien ne part, le registre est rendu', JSON.stringify(regG));
  g.lignes[`harvest_${UID}_wreq_api_v2_transactions_id_feedbacks`] = { uid: UID, method: 'POST', path: '/api/v2/transactions/123/feedback', body: '{"feedback":{"rating":4,"feedback":"Bien","transaction_id":123}}', capturedAt: iso(T0 - 5 * J) };
  await envoyer(g, [{ tx: '901', motif: 'avis' }]);
  const ev = ecrits(g).filter((x) => /feedback/.test(x.chemin)); let cev = {}; try { cev = JSON.parse(ev[0].corps); } catch (_) {}
  dit(ev.length === 1 && /\/transactions\/901\/feedback$/.test(ev[0].chemin) && cev.feedback && cev.feedback.rating === 5 && cev.feedback.feedback.length > 5, 'E4b apprise ⇒ UNE évaluation 5 étoiles, SON commentaire, pour CETTE vente', JSON.stringify(ev));
  await envoyer(g, [{ tx: '901', motif: 'avis' }]);
  dit(ecrits(g).filter((x) => /feedback/.test(x.chemin)).length === 1, 'E4c jamais deux évaluations');
  // E5 — « toujours disponible ? ».
  const dconv = { 811: conv(811, 8111, 61, [ecrit(OPP, 'Bonjour, toujours dispo ?', T0 - 2 * H)]), 812: conv(812, 8112, 63, [ecrit(OPP, 'Toujours dispo ?', T0 - 2 * H)]), 813: conv(813, 8113, 61, [ecrit(OPP, 'Toujours dispo ? Dernier prix ?', T0 - 2 * H)]) };
  const d = monde({ convs: dconv, items, main: bleam({ regles: { dispo: true } }) });
  const rd = await d.ctx.relancesAcheteursCarte({}, sender);
  const dl = Object.fromEntries((rd.lignes || []).filter((x) => x.motif === 'dispo').map((x) => [x.conv, x]));
  dit(dl['811'] && dl['811'].eligible.ok && /disponible/.test(dl['811'].texte || '') && !dl['812'] && !dl['813'], 'E5a question simple, article en ligne ⇒ réponse prête ; réservée ou question composée ⇒ rien', JSON.stringify(Object.keys(dl)));
  await envoyer(d, [{ tx: '8111', motif: 'dispo' }]); await envoyer(d, [{ tx: '8111', motif: 'dispo' }]);
  dit(replies(d, 811).length === 1, 'E5b une réponse par conversation, jamais deux');
  // E6 — l'automatique.
  const a0 = monde({ convs, items });
  const t0 = await a0.ctx.relancesAutoTick();
  dit(t0 && t0.saute === 'eteint' && replies(a0).length === 0, 'E6a automatique éteint par défaut ⇒ rien', JSON.stringify(t0));
  const a1 = monde({ convs, items, main: bleam({ auto: { offre: true }, allumeLe: { offre: T0 - 2 * H } }) });
  await a1.ctx.relancesAutoTick();
  dit(replies(a1).length === 0, 'E6b automatique allumé APRÈS l’offre ⇒ jamais pour elle (pas le passé)');
  const a2 = monde({ convs, items, main: bleam({ auto: { offre: true }, allumeLe: { offre: T0 - 40 * H } }) });
  await a2.ctx.relancesAutoTick(); await a2.ctx.chrome.storage.local.set({ vrmRelancesProchain: {} }); await a2.ctx.relancesAutoTick(); await a2.ctx.chrome.storage.local.set({ vrmRelancesProchain: {} }); await a2.ctx.relancesAutoTick();
  dit(replies(a2).length === 2, 'E6c allumé avant ⇒ une relance par offre, une à la fois, jamais plus', JSON.stringify(replies(a2).map((x) => x.chemin)));
  const a3 = monde({ convs, items, main: bleam({ auto: { livre: true } }) });
  await a3.ctx.relancesAutoTick();
  dit(replies(a3).length === 0, 'E6d l’automatique d’une AUTRE règle n’envoie pas les relances d’offre');
  // E7 — l'après-vente (`msgFinalise`) et la règle « merci » ne se doublent jamais ; la facture vaut aussi pour lui.
  const b = monde({ ventes: [vente(951), vente(952)], txn: { 951: txnRow(450, 'Commande finalisée', 81), 952: txnRow(450, 'Commande finalisée', 82) }, convs: { 9951: conv(9951, 951, 81, [fini(T0 - 5 * H)], 450), 9952: conv(9952, 952, 82, [fini(T0 - 5 * H)], 450) },
    lignes: { email_invoice_tx952: { envoi: { etat: 'envoyee' }, status: 'sent' } }, main: bleam({ regles: { merci: true } }, { msgFinalise: { actif: true, textes: ['Merci pour ta confiance !'] } }) });
  await b.ctx.chrome.storage.local.set({ vrmBleamMemo: { [UID]: { init: T0 - 10 * J, tx: { 951: { vente: T0 - 9 * J }, 952: { vente: T0 - 9 * J } } } } });
  for (let i = 0; i < 3; i++) { await b.ctx.apresVenteTick('banc'); await b.ctx.chrome.storage.local.set({ vrmBleamProchain: {} }); }
  dit(replies(b, 9951).length === 1 && replies(b, 9952).length === 0, 'E7a l’après-vente envoie le merci ; SA facture partie ⇒ pas de merci', JSON.stringify(replies(b).map((x) => x.chemin)));
  await envoyer(b, [{ tx: '951', motif: 'merci' }]);
  dit(replies(b, 9951).length === 1, 'E7b le merci de l’après-vente compte comme LA règle « merci » : jamais deux');
  // E7c — l'inverse : la règle « merci » est déjà partie (registre) ⇒ l'après-vente ne l'envoie pas une 2ᵉ fois.
  const b2 = monde({ ventes: [vente(953)], txn: { 953: txnRow(450, 'Commande finalisée', 83) }, convs: { 9953: conv(9953, 953, 83, [fini(T0 - 5 * H)], 450) },
    lignes: { ['vrm_relances_' + UID]: { envois: { 953: { merci: [T0 - 2 * H] } } } }, main: bleam({ regles: { merci: true } }, { msgFinalise: { actif: true, textes: ['Merci pour ta confiance !'] } }) });
  await b2.ctx.chrome.storage.local.set({ vrmBleamMemo: { [UID]: { init: T0 - 10 * J, tx: { 953: { vente: T0 - 9 * J } } } } });
  for (let i = 0; i < 3; i++) { await b2.ctx.apresVenteTick('banc'); await b2.ctx.chrome.storage.local.set({ vrmBleamProchain: {} }); }
  dit(replies(b2, 9953).length === 0, 'E7c la règle « merci » déjà partie (registre) ⇒ l’après-vente n’en envoie pas un 2ᵉ', JSON.stringify(replies(b2).map((x) => x.chemin)));
}

function panneau() {
  console.log('\nU · l’écran des règles (panneau)');
  const s = fs.readFileSync(BADGE, 'utf8'), ui = fs.readFileSync(UI, 'utf8');
  const motifs = ['offre', 'livre', 'relais', 'merci', 'avis', 'dispo'];
  dit(/const RL_REGLES_ECRAN = \['offre', 'livre', 'relais', 'merci', 'avis', 'dispo'\]/.test(s), 'U1 l’écran liste chaque règle prédéfinie (6) au même endroit');
  dit(/data-rl-regle-case/.test(s) && /data-rl-regle-delai/.test(s) && /data-rl-regle-auto/.test(s) && /data-rl-modele=/.test(s), 'U2 chaque règle : sa case, son délai, son automatique, son message');
  // U2b (revue du 19 déc. soir) : allumer l'automatique passe TOUJOURS par la confirmation — le segment « Automatique » pose rlAutoQ, jamais auto=true.
  dit(/if \(k === 'auto'\) \{ if \(!rlAutoOn\(rlReg, mo\) \|\| !rlRegleOn\(rlReg, mo\)\) \{ rlAutoQ = mo; rendre\(\); \} return; \}/.test(s) && (s.match(/fixer\('auto', mo, true\)/g) || []).length === 1, 'U2b « Automatique » dans la feuille : SA confirmation d’abord, un seul chemin pose auto=true (« Oui, allumer »)');
  dit(/data-rl-ailleurs="\$\{k\}"/.test(s) && ['relanceOffres', 'lotFavoris', 'reponsesRapides', 'rappelEnvoi'].every((k) => s.includes(`rangAilleurs('${k}'`)), 'U3 les règles réglées ailleurs (contre-offre, lot, rappel d’envoi, réponses rapides) sont listées et joignables');
  const cles = [...new Set((s.match(/(?:TU\(|: )'(rr[23]_[a-z0-9_]+)'/g) || []).map((x) => x.replace(/^(?:TU\(|: )'/, '').slice(0, -1)))];
  const manquent = cles.filter((k) => !new RegExp(`\\b${k}: \\{ fr: "[^"]+", en: "[^"]+", es: "[^"]+", it: "[^"]+", de: "[^"]+" \\}`).test(ui));
  dit(cles.length >= 20 && !manquent.length, `U4 chaque texte de l’écran (${cles.length} clés) existe dans les 5 langues`, manquent.join(','));
  for (const m of motifs) dit(new RegExp(`${m}: 'rr2_t_${m}'`).test(s) && new RegExp(`${m}: 'rr2_d_${m}'`).test(s), `U5 la règle « ${m} » a son titre et sa phrase`);
}

(async () => {
  try { await regle(); } catch (e) { dit(false, 'la règle a planté', e && e.stack); }
  try { await reglage(); } catch (e) { dit(false, 'le réglage a planté', e && e.stack); }
  try { await fond(); } catch (e) { dit(false, 'le fond a planté', e && e.stack); }
  try { panneau(); } catch (e) { dit(false, 'le panneau a planté', e && e.stack); }
  console.log(`\n${ko ? '❌' : '✅'} audit-relances-regles : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
