#!/usr/bin/env node
// audit-envois-surs — audit critique du 27 déc. (Julien : « tout doit être parfait ») : ce que l'extension envoie SEULE chez Vinted. Neuf défauts
// prouvés ce jour-là, chacun a son contrôle ici. On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) et la vraie file des favoris
// (api/_lib/favoris-auto.js) sur des données inventées ; aucun appel réel. `AUDIT_BG=` un autre background.js ; `AUDIT_FAV=` un autre dossier
// api/_lib (favoris-auto.js + favoris-file.js) ; `--mutation` : chaque garde retirée doit rendre l'audit rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), LIB = path.join(R, 'api', '_lib'), FAV = process.env.AUDIT_FAV || LIB;
const UID = '111', U = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d', N = 4242, IT = 7001, ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };
const H = 3600000, J = 864e5, T0 = Date.now(), iso = (t) => new Date(t).toISOString(), sec = (t) => Math.floor(t / 1000);
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const essaie = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — exception', String(e && e.stack).slice(0, 400)); } };
const garde = (items = []) => ({ v: 1, at: Date.now(), complet: true, items });
const msg = (qui, texte, t = Date.now() - 600000) => ({ entity_type: 'message', created_at_ts: sec(t), entity: { user_id: qui, body: texte } });
// Un monde : UNE conversation ; `f.vinted` = ce que Vinted montre MAINTENANT (peut différer de la ligne rangée).
function monter({ sect = {}, main = {}, msgs = [msg(999, 'Bonjour, toujours disponible ?')], annonce = {}, conv = {}, garder = [] } = {}) {
  const c0 = Object.assign({ id: N, uuid: U, opposite_user: { id: 999, login: 'lea_banc', feedback_reputation: 1, review_count: 30 }, transaction: { id: 55, item_id: IT, item_title: 'Baskets banc' }, messages: msgs }, conv);
  const etat = { messages: msgs.slice(), lus: 0, panne: false };
  const lignes = { main: Object.assign({ capturedAt: iso(T0), vinted_annonce_numeros: { [IT]: { num: '12', min: '45' } }, vinted_offres_garde: garde(garder), vinted_bleam: { v: 1, comptes: { [UID]: sect } } }, main), vinted_listing_dates: {},
    [`harvest_${UID}_listings`]: { capturedAt: iso(T0 - 6e4), payload: { items: [Object.assign({ id: IT, title: 'Baskets banc', brand_title: 'Banc', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }, annonce)] } },
    [`harvest_${UID}_profile`]: { capturedAt: iso(T0), payload: { user: { id: 111, login: 'banc' } } },
    [`harvest_${UID}_inbox`]: { capturedAt: iso(T0), payload: { conversations: [{ id: N, updated_at: iso(T0 - 6e5) }] } }, [`harvest_${UID}_conv_${N}`]: { capturedAt: iso(T0), payload: { conversation: c0 } } };
  const f = faireFond({ src: SRC, lignes, store: { vrmCloisonne: true }, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
    vinted: (e) => { if (e.methode === 'GET' && /\/conversations\//.test(e.chemin)) { etat.lus++; return etat.panne ? { status: 500, body: {} } : { status: 200, body: { conversation: Object.assign({}, c0, { messages: etat.messages }) } }; } return { status: 404, body: {} }; } });
  const c = f.ctx;
  c.garde = async () => null; c.gardeStricte = async () => null; c.secuGeste = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false;
  c.compterAction = async () => ({ ok: true }); c.compterLecture = async () => ({ ok: true }); c.gardeLecture = async () => null; c.membreExclu = async (u, m) => (m ? false : null); c.negociationPermise = async () => true; c.iaDansOffre = async () => 'non';
  c.noteDecisionAuto = async () => ({ decision: 'ok', note: {} }); c.wait = async () => {}; c.notifierApp = async () => {}; c.attendreEcriture = async () => ({ ok: true }); c.permisGeste = async () => ({ ok: true, plan: 'pro' });
  const gestes = []; let rep = { ok: true, status: 200, vu: true };
  c.interfaceVinted = async (a, g, d) => { gestes.push({ g, conv: String(d.conv), prix: d.prix, texte: d.texte }); return rep; };
  // v18 (28 déc.) une réponse SEULE à une conversation nommée par son uuid part par les requêtes de la page (`raEnvoyerMessage` →
  //   `repondreMessagerie`, comme Vintex), plus par le formulaire. Le même geste est compté ici ; la garde finale que le moteur
  //   lui confie est jouée (elle refuse ⇒ rien ne part), et la réponse de « Vinted » est rendue dans la forme de cette route.
  c.repondreMessagerie = async (uuid, texte, o, opts = {}) => {
    if (typeof opts.gardeFinale === 'function') { const g0 = await opts.gardeFinale(ACC); if (g0) return { ok: false, code: 'garde', raison: 'garde' }; }
    gestes.push({ g: 'message', conv: String(uuid), texte, page: true, uid: opts.uid });
    const r = rep || {};
    return r.ok ? { ok: true } : r.incertain ? { ok: false, code: 'incertain' } : Number(r.status) === 400 ? { ok: false, code: 'refus' } : { ok: false, code: r.sansPage || 'rien', ...(r.attendreMs ? { attendreMs: r.attendreMs } : {}) };
  };
  return Object.assign(f, { gestes, etat, repond: (r) => { rep = r; }, conv: () => f.lignes[`harvest_${UID}_conv_${N}`], stock: c.chrome.storage.local });
}
const RA = { repondreAcheteurs: { actif: true, allumeAt: 1 } }, AG = { agent: { actif: true, allumeAt: 1, repondre: true, negocier: false } };
const NEGO = [msg(999, 'Bonjour, vous pouvez faire un prix ?')];

(async () => {
  console.log('── 1. Vendu ailleurs, réservé, vendu : ni prix ni « toujours disponible »');
  await essaie('1', async () => {
    for (const [nom, o] of [['négociation, vendu ailleurs', { msgs: NEGO, garder: [String(IT)] }], ['négociation, réservé', { msgs: NEGO, annonce: { is_reserved: true } }], ['négociation, vendu', { msgs: NEGO, annonce: { is_closed: true, item_closing_action: 'sold' } }],
      ['négociation, garde absente', { msgs: NEGO, main: { vinted_offres_garde: null } }], ['« toujours disponible ? », vendu ailleurs', { garder: [String(IT)] }]]) {
      const f = monter(Object.assign({ sect: RA }, o)); f.ctx.delaiOffreMs = () => H; await f.ctx.raTick(UID); const j1 = await f.ctx.raJournal(UID); f.ctx.delaiOffreMs = () => 0; for (let i = 0; i < 3; i++) await f.ctx.raTick(UID);
      const j = await f.ctx.raJournal(UID); dit(!f.gestes.length && (j1 || []).some((e) => e.etat === 'au_vendeur') && !(j || []).some((e) => e.etat === 'prevu'), `1 ${nom} ⇒ rien ne part, la conversation est à lui DÈS la décision`, [f.gestes, j1, j]);
    }
    { const f = monter({ sect: RA, msgs: NEGO }); for (let i = 0; i < 3; i++) await f.ctx.raTick(UID); dit(f.gestes.filter((g) => g.g === 'offre').length === 1, '1 en vente, garde fraîche ⇒ la négociation part toujours, une fois', f.gestes); }
    { const f = monter({ sect: RA }); for (let i = 0; i < 3; i++) await f.ctx.raTick(UID); dit(f.gestes.length === 1, '1 en vente ⇒ « toujours disponible » part toujours, une fois', f.gestes); }
    { const f = monter({ sect: RA, msgs: NEGO }); f.ctx.delaiOffreMs = () => H; await f.ctx.raTick(UID); f.lignes.main.vinted_offres_garde = garde([String(IT)]); f.lignes[`vrm_ra_${UID}`].j[0].du = 1; await f.ctx.raTick(UID);
      dit(!f.gestes.length && (await f.ctx.raJournal(UID))[0].etat === 'au_vendeur', '1 vendu ailleurs PENDANT l’attente ⇒ relu au geste, rien ne part', [f.gestes, await f.ctx.raJournal(UID)]); }
    { const f = monter({ sect: AG }); f.ctx.agEnEssai = () => false; f.ctx.delaiOffreMs = () => H; await f.ctx.agentTick(UID); const s = (await f.stock.get('vrmAgentJournal')).vrmAgentJournal; s[UID][0].du = 1; await f.stock.set({ vrmAgentJournal: s }); f.lignes.main.vinted_offres_garde = garde([String(IT)]); await f.ctx.agentTick(UID);
      const e = (await f.ctx.agentJournal(UID))[0]; dit(!f.gestes.length && e.etat === 'a_toi', '1 l’agent aussi : « disponible » relu au geste', [f.gestes, e]); }
    const offre = [{ entity_type: 'offer_request_message', created_at_ts: sec(T0 - 5 * J), entity: { user_id: 999, status: 30, status_title: 'Refusée', current: true, price: { amount: '48', currency_code: 'EUR' }, offer_request_id: 9, transaction_id: 55 } }];
    for (const v of [true, false]) { const f = monter({ sect: { relanceOffres: { actif: true, jours: 1 } }, msgs: offre, garder: v ? [String(IT)] : [] }); const p = []; f.ctx.executerPourAppCoeur = async (m) => { p.push(m.endpoint); return { ok: true, data: { code: 0 } }; }; for (let i = 0; i < 3; i++) await f.ctx.relanceOffresAuto(UID);
      dit(p.length === (v ? 0 : 1), v ? '1 relance automatique d’une offre : jamais sur un article vendu ailleurs' : '1 …et elle part toujours sur un article en vente', p); }
  });

  console.log('── 2. Après-vente : une conversation introuvable ne bloque plus la file ; jamais de merci à une vieille vente');
  const txn = (st, titre) => ({ capturedAt: iso(T0), payload: { transaction: { id: 1, status: st, status_title: titre, item_id: 70000001 } } });
  const vente = (tx, o = {}) => Object.assign({ transaction_id: tx, conversation_id: Number('9' + tx), status: 'Le paiement a été validé', date: iso(T0 - H), title: 'Article ' + tx }, o);
  const apres = async (ventes, { captees = [], uuids = {}, lisible = null } = {}) => {
    const f = monter({ sect: { msgVente: { actif: true, textes: ['Merci !', 'Merci beaucoup !'] } } }); const L = f.lignes;
    L[`harvest_${UID}_orders_sold`] = { capturedAt: iso(T0), payload: { my_orders: [] } }; await f.ctx.apresVenteTick('banc');
    L[`harvest_${UID}_orders_sold`] = { capturedAt: iso(T0 + 1000), payload: { my_orders: ventes } }; for (const v of ventes) L[`harvest_${UID}_txn_${v.transaction_id}`] = txn(200, 'Le paiement a été validé');
    for (const tx of captees) L[`harvest_${UID}_conv_9${tx}`] = { capturedAt: iso(T0), payload: { conversation: { id: Number('9' + tx), ...(uuids[tx] ? { uuid: uuids[tx] } : {}), opposite_user: { id: 7000 + tx }, transaction: { id: tx }, messages: [] } } };
    let lus = 0; f.ctx.lireFilVinted = async (u, conv) => { lus++; return lisible && lisible[conv] ? { ok: true, conversation: { opposite_user: { id: 7999 }, transaction: { id: lisible[conv] } } } : { ok: false, code: 'vinted', status: 404 }; };
    const rs = []; for (let i = 0; i < 6; i++) { await f.stock.set({ vrmBleamProchain: {} }); rs.push(await f.ctx.apresVenteTick('banc')); }
    return { f, rs, lus: () => lus, partis: f.gestes.map((g) => g.conv) };
  };
  await essaie('2', async () => {
    { const r = await apres([vente(502, { conversation_id: U }), vente(503)], { captees: [503] }); dit(r.partis.join() === '9503' && r.lus() === 1, '2 conversation jamais captée : la vente d’après reçoit son message, une seule lecture chez Vinted (puis elle attend)', [r.partis, r.lus(), r.rs]); }
    { const r = await apres([vente(502, { conversation_id: U })], { captees: [502], uuids: { 502: U } }); dit(r.partis.join() === U, '2 commande nommée par son uuid, conversation rangée sous son n° ⇒ trouvée, une fois', [r.partis, r.rs]); }
    { const r = await apres([vente(502, { conversation_id: U })], { captees: [502] }); dit(r.partis.join() === U, '2 …ou retrouvée par SON n° de transaction', [r.partis, r.rs]); }
    { const r = await apres([vente(502, { conversation_id: U })], { lisible: { [U]: 502 } }); dit(r.partis.join() === U && r.lus() === 1, '2 pas rangée ⇒ lue chez Vinted, puis le message part, une fois', [r.partis, r.lus()]); }
    { const r = await apres([vente(502, { conversation_id: U })], { lisible: { [U]: 999 } }); dit(!r.partis.length, '2 la conversation lue est celle d’une AUTRE transaction ⇒ rien', r.partis); }
    { const r = await apres([vente(502, { date: iso(T0 - 5 * J) })], { captees: [502] }); dit(!r.partis.length, '2 une vente d’il y a 5 jours ne reçoit jamais « je prépare ton colis »', r.partis); }
  });

  console.log('── 3. Relances : une commande qui ne peut pas partir recule, les suivantes passent');
  await essaie('3', async () => {
    const f = monter({ sect: { relances: { actif: true, livreJours: 1 } } }); const L = f.lignes, liv = 'Commande livrée !';
    L[`harvest_${UID}_orders_sold`] = { capturedAt: iso(T0), payload: { my_orders: [vente(601, { status: liv, conversation_id: '1b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d' }), vente(602, { status: liv })] } };
    for (const tx of [601, 602]) L[`harvest_${UID}_txn_${tx}`] = txn(300, liv); L[`harvest_${UID}_conv_9602`] = { capturedAt: iso(T0), payload: { conversation: { id: 9602, opposite_user: { id: 7602 }, transaction: { id: 602 }, messages: [] } } };
    f.ctx.lireFilVinted = async () => ({ ok: false, code: 'vinted', status: 404 }); await f.stock.set({ vrmRelancesVu: { [UID]: { 601: { livre: T0 - 6 * J }, 602: { livre: T0 - 5 * J } } } });
    const cle = (/RELANCES_PROCHAIN = '([^']+)'/.exec(fs.readFileSync(SRC, 'utf8')) || [])[1]; const rs = []; for (let i = 0; i < 4; i++) { await f.stock.set({ [cle]: {} }); rs.push(await f.ctx.relancesAutoTick()); }
    dit(f.gestes.map((g) => g.conv).join() === '9602', '3 la 1re, sans conversation lisible, ne bloque plus la 2e (partie une fois)', [f.gestes, rs]);
  });

  console.log('── 4. Favoris automatiques : la file ne se bloque plus à 500, et n’oublie personne');
  await essaie('4', async () => {
    const A = await import(pathToFileURL(path.join(FAV, 'favoris-auto.js'))), F = await import(pathToFileURL(path.join(FAV, 'favoris-file.js')));
    const job = (i, t, o = {}) => Object.assign({ id: `${10000 + i}:${90000 + i}`, notificationId: 'n' + i, itemId: String(10000 + i), recipientId: String(90000 + i), initiator: 'x', etat: 'envoye', auto: true, traiteLe: t, envoyeLe: t, message: 'm', lot: 'auto' }, o);
    const REG = { actif: true, attenteMin: 10, attenteMax: 60, heureDebut: 0, heureFin: 24, jours: [1, 2, 3, 4, 5, 6, 7], parJour: 30, parHeure: 12, lot: true };
    let d = { version: 1, groupes: { o: { jobs: Array.from({ length: 500 }, (_, i) => job(i, T0 - 60 * J + i * 144 * 60000)), active: false, prochain: 0, auto: { reglages: REG, allumeLe: T0 - 90 * J, journal: [] } } }, tentatives: [], enCours: null };
    const pose = (it, qui) => A.ajouterAuto(d, { owner: 'o', maintenant: T0, choisi: { l: { id: 'neuf', date: iso(T0 - 6e4) }, cible: { notificationId: 'neuf', itemId: it, recipientId: qui, initiator: 'y' } }, message: 'Bonjour', extension: { disponible: true } });
    const r = pose('5', '6'); dit(r.valeur.ajoute === true && r.data.groupes.o.jobs.length <= 402, '4 après 500 contacts, le suivant est posé et la file s’allège', r.valeur && [r.valeur.etat, r.data && r.data.groupes.o.jobs.length]);
    if (r.data) { d = r.data; for (const j of d.groupes.o.jobs) if (j.etat === 'attente') { j.etat = 'envoye'; j.traiteLe = T0; } d.groupes.o.active = false; }
    const tous = Array.from({ length: 500 }, (_, i) => A.coupleDejaTraite(d, String(10000 + i), String(90000 + i))).filter(Boolean).length;
    dit(tous === 500, '4 aucun des 500 couples article/personne n’est oublié', tous); dit(pose('10000', '90000').valeur.ajoute === false, '4 …le mode auto ne récrit jamais au plus ancien');
    let refuse = ''; try { F.lancerFile(d, { owner: 'o', targets: [{ itemId: '10000', recipientId: '90000', notificationId: 'n0', initiator: 'x' }], message: 'Bonjour', intervalleMinutes: 1, maintenant: T0 }); } catch (e) { refuse = e.message; } dit(/déjà été préparés/.test(refuse), '4 …SON lancement à la main non plus', refuse);
    const d2 = { version: 1, groupes: { o: { jobs: [], active: false, prochain: 0, traites: { '1:77': [T0 - 10 * J, 'e'], '1:78': [T0 - 40 * J, 'e'] } } }, tentatives: [], enCours: null }; dit(A.contacteRecemment(d2, '77', T0) === true && A.contacteRecemment(d2, '78', T0) === false, '4 30 jours par personne, archivés compris');
    const g = { jobs: Array.from({ length: 450 }, (_, i) => job(i, T0 - 5 * J, i < 40 ? { etat: 'attente' } : i < 60 ? { etat: 'reserve' } : i < 80 ? { etat: 'incertain' } : {})) }; if (F.archiverTraites) F.archiverTraites(g, 100, T0); dit(g.jobs.filter((x) => ['attente', 'reserve', 'incertain'].includes(x.etat)).length === 80 && g.jobs.length === 100, '4 en attente, en vol ou à vérifier : jamais archivés', g.jobs.length);
    dit(F.vueFile(d, 'o').jobs.some((x) => x.id === '10000:90000' && x.etat === 'envoye') , '4 la liste dit toujours « déjà contacté » pour un archivé');
  });

  console.log('── 5. Jamais une deuxième réponse après la sienne');
  await essaie('5', async () => {
    for (const quoi of ['raTick', 'agentTick']) {
      const jour = async (f) => (quoi === 'raTick' ? f.ctx.raJournal(UID) : f.ctx.agentJournal(UID)), bouger = async (f, fn) => { if (quoi === 'raTick') fn(f.lignes[`vrm_ra_${UID}`].j[0]); else { const s = (await f.stock.get('vrmAgentJournal')).vrmAgentJournal; fn(s[UID][0]); await f.stock.set({ vrmAgentJournal: s }); } };
      const pret = async (age) => { const f = monter({ sect: quoi === 'raTick' ? RA : AG }); f.ctx.agEnEssai = () => false; f.ctx.delaiOffreMs = () => H; await f.ctx[quoi](UID); await bouger(f, (e) => { e.at = Date.now() - age; e.du = 1; }); f.conv().capturedAt = iso(Date.now() - age + 60000); return f; };
      { const f = await pret(20 * 60000); f.etat.messages = f.etat.messages.concat(msg(111, 'Oui, toujours dispo !', Date.now())); await f.ctx[quoi](UID); dit(!f.gestes.length && f.etat.lus >= 1, `5 ${quoi} : il a répondu depuis son téléphone ⇒ fil relu, rien ne part`, [f.gestes, await jour(f)]); }
      { const f = await pret(20 * 60000); await f.ctx[quoi](UID); dit(f.gestes.length === 1, `5 ${quoi} : personne n’a répondu ⇒ la réponse part`, [f.gestes, await jour(f)]); }
      // v18 (28 déc.) la réponse seule part par la page (uuid, compte de la décision) ; une page qui n'a RIEN envoyé n'est jamais « fait ».
      if (quoi === 'raTick') {
        { const f = await pret(20 * 60000); await f.ctx[quoi](UID); const g0 = f.gestes[0] || {}; dit(f.gestes.length === 1 && g0.page === true && g0.conv === U && String(g0.uid) === UID, '5 raTick : la réponse part par la page, sur la conversation nommée par son uuid, au nom du compte de la décision', f.gestes); }
        { const f = await pret(20 * 60000); f.repond({ ok: false, status: 0, rienParti: true, sansPage: 'onglet' }); await f.ctx[quoi](UID); const e = (await jour(f))[0];
          dit(e.etat === 'prevu' && Number(e.essais) === 1 && e.du > Date.now(), '5 raTick : la page n’a rien envoyé ⇒ jamais « fait », réessayé plus tard', e); }
      }
      { const f = await pret(20 * 60000); f.etat.panne = true; await f.ctx[quoi](UID); const e = (await jour(f))[0]; dit(!f.gestes.length && e.etat === 'prevu' && e.du > Date.now(), `5 ${quoi} : pas relu ⇒ pas envoyé, réessayé plus tard`, e); }
      { const f = await pret(20 * 60000); f.ctx.compterLecture = async () => ({ ok: false }); await f.ctx[quoi](UID); dit(!f.gestes.length && f.etat.lus === 0, `5 ${quoi} : budget de lecture épuisé ⇒ aucune lecture, rien ne part`, f.etat.lus); }
      { const f = await pret(30 * H); await f.ctx[quoi](UID); const e = (await jour(f))[0]; dit(!f.gestes.length && ['au_vendeur', 'a_toi'].includes(e.etat), `5 ${quoi} : décidée il y a 30 h ⇒ à lui, jamais envoyée`, e); }
    }
  });

  console.log('── 6. La réponse d’absence relit le fil');
  await essaie('6', async () => {
    const parti = Date.now() - 5 * H, sej = { au: '2099-01-05', repondre: true, texteAbsence: 'Je suis absent, je réponds à mon retour.', parti: { at: parti }, rentre: null };
    const abs = async ({ siens = false, iso: enIso = false, panne = false } = {}) => { const m1 = msg(999, 'Bonjour', parti - J), f = monter({ msgs: [m1], main: { vrm_vacances_sejour: sej } }); await f.ctx.absenceTick(UID);
      const m2 = msg(999, 'Tu es là ?', Date.now() - 2 * H); if (enIso) m2.created_at_ts = iso(Date.now() - 2 * H); f.conv().payload.conversation.messages = [m1, m2]; f.conv().capturedAt = iso(Date.now() - H); f.etat.messages = siens ? [m1, m2, msg(111, 'Oui !', Date.now() - 600000)] : [m1, m2]; f.etat.panne = panne; for (let i = 0; i < 3; i++) await f.ctx.absenceTick(UID); return f; };
    let f = await abs({ siens: true }); dit(!f.gestes.length, '6 il a déjà répondu depuis son téléphone ⇒ aucune réponse d’absence', f.gestes); f = await abs(); dit(f.gestes.length === 1, '6 sinon elle part, une seule fois', f.gestes);
    f = await abs({ iso: true }); dit(f.gestes.length === 1, '6 l’heure du message écrite en texte ISO (anciennes captures) est lue', f.gestes); f = await abs({ panne: true }); dit(!f.gestes.length && f.etat.lus === 1, '6 fil pas relu ⇒ rien, et pas une lecture par minute', [f.gestes, f.etat.lus]);
  });

  console.log('── 7. Une conversation a deux noms (n° et uuid)');
  await essaie('7', async () => {
    const offre = [{ entity_type: 'offer_request_message', created_at_ts: sec(T0 - H), entity: { user_id: 999, status: 10, current: true, price: { amount: '50', currency_code: 'EUR' }, offer_request_id: 9, transaction_id: 55 } }];
    const f = monter({ msgs: offre }); f.lignes[`vrm_ra_${UID}`] = { v: 1, j: [{ id: 'm:1', conv: U, etat: 'au_vendeur', at: Date.now(), raison: 'hors_annonce' }] }; const [o] = await f.ctx.offresEnAttente(UID);
    const a = await f.ctx.arretOffreIA(UID, o, { actif: true, allumeAt: 1 }, 'contre', { it: { title: 'x', price: { amount: '60' } } }, null); dit(a === 'main_rendue', '7 main rendue sous l’uuid ⇒ l’IA ne renégocie pas sous le n°', a);
    const p = [await f.ctx.raPrevenir(UID, { conv: U }, 'x'), await f.ctx.raPrevenir(UID, { conv: String(N) }, 'x')]; dit(p.join() === 'true,false', '7 une seule notification par conversation', p);
    dit(f.ctx.mesuresDonnees([{ conv: U, manque: 'mesures', at: 1 }], String(N), [{ deMoi: true, at: 5, texte: 'La semelle fait 27 cm' }], [U]) !== '', '7 SES mesures sont retenues sous l’autre nom');
  });

  console.log('── 8. L’agent : un message pas parti n’est pas « refusé »');
  await essaie('8', async () => {
    const f = monter({ sect: AG }); f.ctx.agEnEssai = () => false; f.repond({ ok: false, status: 0, rienParti: true, sansPage: 'onglet' }); await f.ctx.agentTick(UID); let e = (await f.ctx.agentJournal(UID))[0]; dit(e.etat === 'prevu' && e.essais === 1, '8 onglet fermé ⇒ il redevient prévu', e);
    for (let i = 0; i < 2; i++) { const s = (await f.stock.get('vrmAgentJournal')).vrmAgentJournal; s[UID][0].du = 1; await f.stock.set({ vrmAgentJournal: s }); await f.ctx.agentTick(UID); } e = (await f.ctx.agentJournal(UID))[0]; dit(e.etat === 'a_toi' && f.gestes.length === 3, '8 trois essais, puis « à toi »', [e, f.gestes.length]);
  });

  console.log('── 9. Une offre que Vinted n’a pas prise est dite');
  await essaie('9', async () => {
    for (const [nom, r, re] of [['refusée', { ok: false, status: 400, error: 'erreur 400' }, /à toi de la trancher/], ['incertaine', { ok: false, status: 0, incertain: true }, /peut-être/]]) {
      const f = monter({ main: { vinted_offres_auto: true }, msgs: [{ entity_type: 'offer_request_message', created_at_ts: sec(T0 - H), entity: { user_id: 999, status: 10, current: true, price: { amount: '50', currency_code: 'EUR' }, offer_request_id: 9, transaction_id: 55 } }] });
      let n = 0; f.ctx.repondreOffre = async () => { n++; return r; }; for (let i = 0; i < 4; i++) await f.ctx.autoAccepterOffres(UID); dit(n === 1 && f.j.journal.filter((x) => re.test(x)).length === 1, `9 acceptation ${nom} : dite une fois, jamais rejouée`, [n, f.j.journal]);
    }
  });

  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ envois automatiques : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'); let mal = 0; const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'envs-'));
    const lancer = (nom, env) => { const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, ...env }, encoding: 'utf8' }); if (x.status === 0) mal++; console.log(`  ${x.status ? '✅' : '❌'} mutation « ${nom} » ⇒ ${x.status ? 'rouge' : 'PASSE'}`); };
    const MUT = [['la page qui n’a rien envoyé comptée « fait »', "  return { ok: false, rienParti: true, sansPage: code || 'rien',", "  return { ok: true, code: code || 'rien',"], ['négociation sans preuve', "if (plan.geste === 'negocier' && (etatA !== 'en_vente' || gdA))", 'if (false)'], ['disponible vendu ailleurs', "const etatA = gdA === 'vendue-ailleurs' ? 'vendue_ailleurs' : etats ? etats", 'const etatA = etats ? etats'], ['article pas relu au geste', "if (du.sorte === 'nego' || du.type === 'dispo') {", 'if (false) {'],
      ['relance sans garde', "if (gd) { noterDiag('relance_auto_garde_' + gd);", "if (false) { noterDiag('x');"], ['après-vente en tête de file', '    sansFil++;\n    if (essaye) continue;', '    return { lecture: true };'], ['vieille vente', "{ e[d] = 'trop-tard'; continue; }", '{}'], ['autre transaction', '(!txL || String(txL) === String(a.tx))', 'true'],
      ['relance sans recul', '!(Number(recul[cleR(x)]) > t)', 'true'], ['fil d’après la décision', 'Math.max(Number(apres) || 0, Date.now() - FIL_FRAIS_MS)', 'Number(apres)'], ['décision sans âge', 'DECISION_MAX_MS = 12 * 3600000', 'DECISION_MAX_MS = 1e15'], ['absence sans relecture', "if (dF.geste !== 'repondre') {", 'if (false) {'], ['absence sans recul', 'if (Number(recul[f.conv]) > Date.now()) continue;', ''],
      ['date ISO', 'const t = Date.parse(String(v)); return t > 0 ? t : null; };\nfunction filPanneauDe', 'return null; };\nfunction filPanneauDe'], ['un seul nom', "...aliasConv(...(Array.isArray(alias) ? alias : []))", ''], ['prévenu deux fois', 'if (noms.some((k) => prev[k]))', 'if (prev[conv])'], ['message refusé', "if (du.sorte === 'message' && r && r.ok !== true && !r.incertain", 'if (false && !r.incertain'], ['offre muette', "if (!(r && r.code === 'garde-prix')) logActivity(", 'if (false) logActivity(']];
    for (const [nom, a, b] of MUT) { if (s.split(a).length !== 2) { console.log('  ❌ mutation introuvable : ' + nom); mal++; continue; } const p = path.join(d, 'background.js'); fs.writeFileSync(p, s.replace(a, () => b)); lancer(nom, { AUDIT_BG: p }); }
    // La file des favoris : copie des deux fichiers, leurs autres imports rendus absolus.
    const MF = [['registre jamais écrit', 'favoris-file.js', "if(e!=='x')t[j.id]=", "if(false)t[j.id]="], ['registre jamais lu', 'favoris-auto.js', '||Array.isArray(g.traites?.[id])', ''], ['30 jours oubliés', 'favoris-auto.js', "v[1]!=='z'&&id.endsWith(':'+recipientId)", 'false'], ['lancement qui oublie', 'favoris-file.js', "if(v[1]!=='z')connus.add(id)", 'if(false)connus.add(id)'], ['file jamais allégée', 'favoris-auto.js', 'archiverTraites(g,GARDES_FILE,maintenant);', '']];
    for (const [nom, fic, a, b] of MF) { const dir = path.join(d, 'fav'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}'); let vu = false;
      for (const x of ['favoris-auto.js', 'favoris-file.js']) { let t = fs.readFileSync(path.join(LIB, x), 'utf8'); if (x === fic && t.split(a).length === 2) { t = t.replace(a, () => b); vu = true; } t = t.replace(/from\s*'(\.[^']+)'/g, (m, q) => (/\/favoris-(auto|file)\.js$/.test(q) ? m : `from '${pathToFileURL(path.join(LIB, q))}'`)); fs.writeFileSync(path.join(dir, x), t); }
      if (!vu) { console.log('  ❌ mutation introuvable : ' + nom); mal++; continue; } lancer(nom, { AUDIT_FAV: dir }); }
    fs.rmSync(d, { recursive: true, force: true }); console.log(mal ? `\n❌ ${mal} mutation(s) non détectée(s)` : '\n✅ chaque mutation est détectée'); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
