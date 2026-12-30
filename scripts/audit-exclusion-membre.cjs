#!/usr/bin/env node
// audit-exclusion-membre (23 déc., ext. 5.779 `exclumembre`) — « EXCLURE UN ACHETEUR » (idée validée par Julien le 23 déc.).
// Sur SON toucher (une conversation, un favori, une offre), un membre Vinted (identifiant `user_id`, jamais un pseudo) ne
// reçoit plus de message aux favoris, ni d'offre automatique, ni de relance, ni de réponse automatique — sur tous ses comptes
// ou sur CE compte (son choix) ; réversible ; la liste se voit dans Réglages. Chaque file et chaque moteur est EXÉCUTÉ ici :
//  E1. le bloc <exclusion-membre-regle> est le même dans api/_lib/ebay-crm-regle.js et background.js (--recopie) ;
//  E2. la règle : « tous » / « ce compte » ; pas su ⇒ null ; un pseudo n'exclut personne ; normaliserExclus garde `compte` ;
//  E3. le moteur d'offres (vrai background.js, fausse base, faux Vinted qui compte) : exclu ⇒ ni acceptation, ni refus, ni
//      contre-offre ; exclu d'un AUTRE compte ⇒ accepté ; liste pas lue ⇒ rien ; témoin accepté ;
//  E4. l'Agent VRM : exclu ⇒ aucune décision ni geste ; exclu APRÈS la décision ⇒ « à toi », rien ne part ;
//  E5. « Relancer seul » (offres) : jamais vers un exclu ; témoin part ;
//  E6. les relances aux acheteurs (auto / série) : exclu ⇒ rien ; SON toucher sur une relance reste à lui ;
//  E7. les réponses automatiques (IA) : exclu ⇒ aucune décision ; exclu au moment du geste ⇒ sautée, rien ne part ;
//  E8. l'après-vente : exclu ⇒ aucun message (noté « exclu ») ; liste pas lue ⇒ rien ce passage ;
//  E9. le message aux favoris AU GESTE (`executerMessageFavori`) : exclu ⇒ « ignore / exclu », aucune écriture chez Vinted ;
//  E10. la file serveur (`reserverFile`) : « sur ce compte » ne retire le favori que de CE compte ;
//  E11. la route (`exclure` / `reintegrer`, portée) : deux entrées (tous, ce compte) ; réintégrer retire celle touchée.
//  E12. « Exclure » depuis le PANNEAU (`exclureMembrePanneau`) : offre ⇒ l'acheteur de CETTE conversation, favori ⇒ le user_id du
//       lien natif de SA notification (même règle que les lots), jamais un numéro ni un pseudo venus du panneau ; choix exigé.
// --prouve : chaque garde retirée dans une copie ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const F_REGLE = path.join(R, 'api/_lib/ebay-crm-regle.js'), F_BG = path.join(R, 'vinted-sync-extension/background.js');
const DEB = '// <exclusion-membre-regle>', FIN = '// </exclusion-membre-regle>';
const bloc = (t) => { const i = t.indexOf(DEB), j = t.indexOf(FIN); return i < 0 || j < 0 ? null : t.slice(i, j + FIN.length); };
if (process.argv.includes('--recopie')) {
  const b = bloc(fs.readFileSync(F_REGLE, 'utf8')); const bg = fs.readFileSync(F_BG, 'utf8'); const vieux = bloc(bg);
  if (!b || !vieux) { console.log('❌ bloc introuvable'); process.exit(1); }
  fs.writeFileSync(F_BG, bg.replace(vieux, () => b)); console.log('✅ bloc <exclusion-membre-regle> recopié'); process.exit(0);
}
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const BG = fs.readFileSync(argSrc, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + d : '')); } };

(async () => {
  // ── E1 / E2 ──
  const b = bloc(BG);
  dit(!!b && (argSrc !== F_BG || b === bloc(fs.readFileSync(F_REGLE, 'utf8'))), 'E1 le bloc <exclusion-membre-regle> est le même dans la règle partagée et le fond');
  const c0 = {}; try { vm.runInNewContext((b || '') + '\n;globalThis.__f = { membreVintedExclu, exclusPourCompte };', c0); } catch (e) { dit(false, 'E2 bloc exécutable', e.message); }
  const M = c0.__f || {};
  const L = [{ site: 'vinted', id: '501' }, { site: 'vinted', id: '502', compte: '111' }, { site: 'ebay', id: 'bob' }];
  dit(M.membreVintedExclu && M.membreVintedExclu(L, '111', '501') === true && M.membreVintedExclu(L, '222', '501') === true, 'E2 « sur tous mes comptes » : exclu sur chaque compte');
  dit(M.membreVintedExclu && M.membreVintedExclu(L, '111', '502') === true && M.membreVintedExclu(L, '222', '502') === false, 'E2 « sur ce compte » : exclu sur CE compte seulement');
  dit(M.membreVintedExclu && M.membreVintedExclu(null, '111', '501') === null && M.membreVintedExclu(L, '111', 'acheteur501') === null && M.membreVintedExclu(L, '111', '') === null, 'E2 liste pas lue ou membre illisible (pseudo, vide) ⇒ null : l’automatisme s’abstient');
  const regle = await import(F_REGLE);
  const n = regle.normaliserExclus({ liste: [{ site: 'vinted', id: '9', compte: '111' }, { site: 'vinted', id: '9' }, { site: 'vinted', id: '9', compte: '111' }, { site: 'vinted', id: 'pseudo' }] }).liste;
  dit(n.length === 2 && n.some((e) => e.compte === '111') && n.some((e) => !e.compte), 'E2 normaliserExclus garde les deux portées (tous, ce compte), dédoublonne, refuse un pseudo', JSON.stringify(n));
  dit(regle.estExclu({ liste: n }, 'vinted', '9', '222') === true && regle.estExclu({ liste: [{ site: 'vinted', id: '9', compte: '111' }] }, 'vinted', '9', '222') === false, 'E2 estExclu (serveur) suit la même portée');

  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111';
  const EXCL = (l) => ({ v: 1, liste: l });
  const GARDE_OK = () => ({ v: 1, at: Date.now(), items: [], complet: true, manques: [], ambigus: 0 });
  const conv = ({ item, tx, oid, price, user }) => ({ capturedAt: new Date().toISOString(), payload: { conversation: {
    id: '8' + oid, description: 'Nike Air', opposite_user: { id: user, login: 'acheteur' + user, feedback_reputation: 0.96, review_count: 40 }, transaction: { item_id: String(item) },
    messages: [{ entity_type: 'offer_request_message', entity: { user_id: user, current: true, status: 10, status_title: '', price: { amount: String(price), currency_code: 'EUR' }, transaction_id: Number(tx), offer_request_id: Number(oid) } }] } } });
  const monter = ({ offres, exclus = null, paliers = false, prix = '70.0', bleam = null, lectureKO = null }) => {
    const nums = {}, lignes = {};
    for (const o of offres) { nums[String(o.item)] = { num: String(o.item), min: o.min, refuse: o.refuse }; lignes[`harvest_${UID}_conv_${o.oid}`] = conv(o); }
    lignes.main = { vinted_offres_auto: !paliers, vinted_annonce_numeros: nums, vinted_offres_garde: GARDE_OK(), vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } },
      ...(paliers ? { vinted_offres_paliers: { actif: true, paliers: [50, 80, 100], messages: [] } } : {}) };
    lignes['harvest_' + UID + '_listings'] = { payload: { items: offres.map((o) => ({ id: o.item, title: 'Paire', price: { amount: prix } })) } };
    if (exclus) lignes.vrm_crm_exclus = EXCL(exclus);
    if (bleam) lignes.vrm_reglages_auto = { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: bleam } } } };
    const f = faireFond({ src: argSrc, lignes, connecte: UID, lectureKO: lectureKO || (() => false), vinted: (e) => {
      const m = /^\/api\/v2\/conversations\/(8\d+)$/.exec(e.chemin); const l = m && e.methode === 'GET' ? lignes[`harvest_${UID}_conv_${m[1].slice(1)}`] : null;
      if (l) return { status: 200, body: { conversation: l.payload.conversation } };
      return { status: 200, body: { code: 0 } }; } });
    f.ctx.secuGeste = async () => null; f.ctx.porteDiscretion = async () => null;
    return f;
  };
  const passer = async (f, n = 3) => { let t = 0; for (let i = 0; i < n; i++) { const pv = f.store.vrmOffresPrevues || {}; for (const k in pv) if (pv[k]) pv[k].at = Date.now() - 1000; try { t += await f.ctx.autoAccepterOffres(UID); } catch (_) {} } return t; };
  const accepts = (f) => f.j.vinted.filter((v) => v.methode === 'PUT' && /\/offer_requests\/\d+\/accept$/.test(v.chemin)).length;
  const refus = (f) => f.j.vinted.filter((v) => v.methode === 'PUT' && /\/offer_requests\/\d+\/reject$/.test(v.chemin)).length;
  const contres = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /\/transactions\/\d+\/offers$/.test(v.chemin)).length;
  const UNE = { item: 444, tx: 9001, oid: 7001, price: 45, min: 40, user: 501 };

  // ── E3 — le moteur d'offres ──
  let f = monter({ offres: [UNE] });
  await passer(f);
  dit(accepts(f) === 1, 'E3 (témoin) membre non exclu, offre ≥ prix mini : acceptée une fois', `accepts=${accepts(f)}`);
  f = monter({ offres: [UNE], exclus: [{ site: 'vinted', id: '501' }] });
  await passer(f, 4);
  dit(accepts(f) === 0 && !(f.store.vrmOffresFaites || {})[String(UNE.oid)], 'E3 membre exclu (tous ses comptes) : JAMAIS accepté (4 passages), l’offre reste à lui', `accepts=${accepts(f)}`);
  f = monter({ offres: [Object.assign({}, UNE, { price: 20, min: 40, refuse: 30 })], exclus: [{ site: 'vinted', id: '501' }] });
  await passer(f, 3);
  const fT = monter({ offres: [Object.assign({}, UNE, { price: 20, min: 40, refuse: 30 })] }); await passer(fT, 3);
  dit(refus(f) === 0 && refus(fT) >= 1, 'E3 membre exclu : aucun REFUS automatique non plus (témoin : le refus part)', `${refus(f)} / ${refus(fT)}`);
  f = monter({ offres: [UNE], paliers: true, exclus: [{ site: 'vinted', id: '501' }] });
  await passer(f, 3);
  const fP = monter({ offres: [UNE], paliers: true }); await passer(fP, 3);
  dit(contres(f) === 0 && contres(fP) === 1, 'E3 membre exclu : aucune CONTRE-OFFRE par paliers (témoin : elle part)', `${contres(f)} / ${contres(fP)}`);
  f = monter({ offres: [UNE], exclus: [{ site: 'vinted', id: '501', compte: '222' }] });
  await passer(f);
  dit(accepts(f) === 1, 'E3 exclu « sur un AUTRE compte » seulement : accepté sur celui-ci', `accepts=${accepts(f)}`);
  f = monter({ offres: [UNE], exclus: [{ site: 'vinted', id: '501', compte: UID }] });
  await passer(f);
  dit(accepts(f) === 0, 'E3 exclu « sur ce compte » : rien sur ce compte', `accepts=${accepts(f)}`);
  f = monter({ offres: [UNE], exclus: [], lectureKO: (u) => /vrm_crm_exclus/.test(u) });
  await passer(f, 3);
  dit(accepts(f) === 0 && f.j.diags.some((d) => /^exclu_pas_su_/.test(d)), 'E3 liste d’exclusion PAS LUE : rien ne part (jamais « personne n’est exclu »)', `accepts=${accepts(f)}`);

  // E3 bis — la contre-offre automatique appelée directement (paliers, agent, réponses passent par elle)
  {
    const fc = monter({ offres: [UNE], exclus: [{ site: 'vinted', id: '501' }] });
    const r = await fc.ctx.contreOffreAuto({ uid: UID, acc: { vinted_user_id: UID }, o: { conv: '87001', tx: '9001', item: '444', acheteur: '501', par: 'palier' }, prix: 60, messages: [] }).catch((e) => ({ err: e.message }));
    const r2 = await fc.ctx.contreOffreAuto({ uid: UID, acc: { vinted_user_id: UID }, o: { conv: '87001', tx: '9001', item: '444', par: 'agent' }, prix: 60, messages: [] }).catch((e) => ({ err: e.message }));
    dit(r && r.rienParti && r.code === 'exclu' && r2 && r2.rienParti && r2.code === 'exclusion-pas-sue' && contres(fc) === 0, 'E3 contre-offre automatique : exclu ⇒ rien ne part ; acheteur inconnu ⇒ rien ne part non plus', JSON.stringify([r && r.code, r2 && r2.code]));
  }
  // ── E4 — l'Agent VRM ──
  const agent = async (exclus, exclureApres = false) => {
    const fa = monter({ offres: [Object.assign({}, UNE, { price: 70, min: 85 })], bleam: { agent: { actif: true, allumeAt: 1 } }, paliers: true, prix: '100.0', exclus: exclureApres ? [] : exclus });
    fa.lignes.main.vinted_offres_auto = false; fa.lignes.main.vinted_offres_paliers.actif = false;
    const c = fa.ctx; const gestes = [];
    c.garde = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.annonceIndisponibleLue = async () => '';
    c.pauseCompteBloqueDit = async () => null; c.relireOffre = async () => ({ etat: 'attend' });
    c.repondreOffre = async (x) => { gestes.push({ g: x.quoi }); return { ok: true }; };
    const contre0 = c.contreOffreAuto;
    c.contreOffreAuto = async (x) => { const r = await contre0.call(c, Object.assign({}, x, { o: Object.assign({}, x.o, { acheteur: x.o.acheteur }) })).catch(() => null); if (!(r && r.rienParti && /exclu/.test(String(r.code || '')))) gestes.push({ g: 'contre', prix: x.prix }); return { ok: true }; };
    if (exclureApres) {
      // la décision s'écrit (passage 1, essai coupé par un délai), puis il exclut, puis le geste dû
      c.delaiOffreMs = () => 3600000; await c.agentTick(UID);
      fa.lignes.vrm_crm_exclus = EXCL(exclus); delete fa.store.vrmExclusMembres;
      const J = fa.store.vrmAgentJournal || {}; for (const k in J) for (const e of J[k] || []) if (e) e.du = Date.now() - 1000;
      c.delaiOffreMs = () => 0;
    }
    for (let i = 0; i < 3; i++) await c.agentTick(UID);
    return { gestes, J: (await c.agentJournal(UID)) || [] };
  };
  let a = await agent([{ site: 'vinted', id: '501' }]);
  dit(a.gestes.length === 0 && !a.J.some((e) => e.sorte === 'offre'), 'E4 Agent VRM, membre exclu : aucune décision, aucun geste', JSON.stringify(a.gestes));
  a = await agent(null);
  dit(a.gestes.length === 1, 'E4 (témoin) membre non exclu : l’agent négocie', JSON.stringify(a.gestes));
  a = await agent([{ site: 'vinted', id: '501' }], true);
  dit(a.gestes.length === 0 && a.J.some((e) => e.sorte === 'offre' && e.raison === 'membre_exclu' && e.etat === 'a_toi'), 'E4 exclu APRÈS la décision : au geste, « à toi » (membre exclu), rien ne part', JSON.stringify({ g: a.gestes, J: a.J.map((e) => [e.etat, e.raison]) }));

  // ── E5 — « Relancer seul » (les offres) ──
  {
    const J = 86400000, now = Date.now(), CONV = '87001';
    const L0 = { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] }, vinted_annonce_numeros: { '7001': { min: '50' } }, vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } } }, vinted_listing_dates: {},
      ['harvest_' + UID + '_listings']: { payload: { items: [{ id: 7001, title: 'Nike Dunk', price: { amount: '60.0' } }] } },
      ['harvest_' + UID + '_conv_' + CONV]: { capturedAt: new Date(now).toISOString(), payload: { conversation: { id: Number(CONV), opposite_user: { id: 999, login: 'a9', feedback_reputation: 0.96, review_count: 30 }, transaction: { id: 55, item_id: 7001 },
        messages: [{ entity_type: 'offer_request_message', created_at_ts: Math.floor((now - 5 * J) / 1000), entity: { user_id: 999, status: 30, status_title: 'Refusée', price: { amount: '40.0' }, transaction_id: 55, offer_request_id: 66 } }] } } },
      vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: { relanceOffres: { actif: true, jours: 3, taux: 10 } } } } } } };
    const rel = async (exclus) => {
      const Lx = JSON.parse(JSON.stringify(L0)); if (exclus) Lx.vrm_crm_exclus = EXCL(exclus);
      const Fd = faireFond({ src: argSrc, lignes: Lx, connecte: UID }); const g = [];
      Fd.ctx.compteConnecte = async () => UID; Fd.ctx.garde = async () => null; Fd.ctx.annonceIndisponibleLue = async () => ''; Fd.ctx.delaiOffreMs = () => 0; Fd.ctx.facteurPrudence = async () => 1; Fd.ctx.secuGeste = async () => null;
      Fd.ctx.executerPourAppCoeur = async (req) => { g.push(req); return { ok: true, status: 200, data: { code: 0 } }; };
      Fd.ctx.interfaceVinted = async (acc, geste) => { g.push({ geste }); return { ok: true, status: 200, data: { code: 0 }, vu: true }; };
      for (let i = 0; i < 3; i++) await Fd.ctx.relanceOffresAuto(UID);
      return g.length;
    };
    const nE = await rel([{ site: 'vinted', id: '999' }]), nT = await rel(null);
    dit(nE === 0 && nT >= 1, 'E5 « Relancer seul » : jamais vers un membre exclu (témoin : la relance part)', `${nE} / ${nT}`);
  }

  // ── E6 — les relances aux acheteurs ──
  {
    const rl = async (exclus, mode) => {
      const L1 = { ['harvest_' + UID + '_conv_321']: { capturedAt: new Date().toISOString(), payload: { conversation: { id: 321, opposite_user: { id: 777, login: 'b7' }, transaction: { id: 55, item_id: 7001 }, messages: [] } } } };
      if (exclus) L1.vrm_crm_exclus = EXCL(exclus);
      const Fd = faireFond({ src: argSrc, lignes: L1, connecte: UID }); const g = [];
      const c = Fd.ctx;
      c.relancesLire = async () => ({ memoOk: true, heure: 0, reglage: {}, lignes: [{ tx: '55', conv: '321', motif: 'dispo', eligible: { ok: true, rang: 1 } }] });
      c.relanceTexte = async () => ({ texte: 'Toujours disponible si besoin.', n: 1 });
      c.cadenceCompte = async () => ({ favorisHeure: 15 }); c.relanceNoter = async () => true; c.relanceRetirer = async () => true;
      c.gardeStricte = async () => null; c.attendreEcriture = async () => ({ ok: true }); c.avecActionPlein = async (k, o, fn) => fn();
      c.interfaceVinted = async (acc, geste) => { g.push(geste); return { ok: true, status: 200, data: { code: 0 }, vu: true }; };
      const r = await c.relanceUne(UID, { tx: '55', motif: 'dispo' }, { mode });
      return { n: g.length, r };
    };
    const e1 = await rl([{ site: 'vinted', id: '777' }], 'auto'), e2 = await rl([{ site: 'vinted', id: '777' }], 'serie'), e3 = await rl([{ site: 'vinted', id: '777' }], 'clic'), e4 = await rl(null, 'auto');
    dit(e1.n === 0 && e1.r && e1.r.code === 'exclu' && e2.n === 0, 'E6 relance automatique ou en série : rien vers un membre exclu', JSON.stringify([e1.r, e2.r && e2.r.code]));
    dit(e3.n === 1 && e4.n === 1, 'E6 SON toucher sur UNE relance reste à lui ; (témoin) non exclu : la relance automatique part', `${e3.n} / ${e4.n}`);
  }

  // ── E7 — les réponses automatiques ──
  {
    const ra = async (exclus, auGeste = false) => {
      const L2 = { ['harvest_' + UID + '_inbox']: { payload: { conversations: [{ id: 654 }] } },
        ['harvest_' + UID + '_conv_654']: { capturedAt: new Date().toISOString(), payload: { conversation: { id: 654, opposite_user: { id: 888, login: 'c8' }, transaction: { id: 56, item_id: 7002, current_user_side: 'seller' }, messages: [{ entity_type: 'message', created_at_ts: Math.floor(Date.now() / 1000) - 60, entity: { user_id: 888, body: 'Encore dispo ?' } }] } } } };
      if (exclus) L2.vrm_crm_exclus = EXCL(exclus);
      const Fd = faireFond({ src: argSrc, lignes: L2, connecte: UID }); const c = Fd.ctx; const decides = [], envois = [], notes = [];
      c.bleamCompte = async () => ({ repondreAcheteurs: { actif: true, allumeAt: 1 } }); c.precieuxBloque = async () => false; c.garde = async () => null; c.lireFreinRepub = async () => null;
      c.secuGeste = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1;
      c.raLigne = async () => ({ j: auGeste ? [{ id: 'r:654:x', sorte: 'message', conv: '654', cle: '654:x', etat: 'prevu', du: Date.now() - 1000, at: Date.now() - 60000, texte: 'Oui' }] : [] });
      c.raNoter = async (u, e) => { notes.push(e); return true; };
      c.raDecider = (ctx) => { decides.push(ctx.conv); return { geste: 'rien' }; };
      c.raFilFrais = async () => ({ opp: '888', messages: [{ deMoi: false, texte: 'Encore dispo ?' }], brut: [] });
      c.rrQuestionEnAttente = () => 'Encore dispo ?'; c.agEmpreinte = () => 'x';
      c.interfaceVinted = async () => { envois.push(1); return { ok: true }; };
      try { await c.raTick(UID); } catch (_) {}
      return { decides: decides.length, envois: envois.length, notes };
    };
    const x1 = await ra([{ site: 'vinted', id: '888' }]), x2 = await ra(null);
    dit(x1.decides === 0 && x2.decides === 1, 'E7 réponses automatiques : la conversation d’un membre exclu n’est même pas jugée (témoin : jugée)', `${x1.decides} / ${x2.decides}`);
    const x3 = await ra([{ site: 'vinted', id: '888' }], true);
    dit(x3.envois === 0 && x3.notes.some((e) => e.fin === 'membre_exclu'), 'E7 exclu au moment du geste : la réponse prévue est sautée (membre exclu), rien ne part', JSON.stringify(x3.notes));
  }

  // ── E8 — l'après-vente ──
  {
    const av = async (exclus, ko = false) => {
      const L3 = { ['harvest_' + UID + '_conv_432']: { capturedAt: new Date().toISOString(), payload: { conversation: { id: 432, opposite_user: { id: 666, login: 'd6', feedback_reputation: 0.98, review_count: 20 } } } } };
      if (exclus) L3.vrm_crm_exclus = EXCL(exclus);
      const Fd = faireFond({ src: argSrc, lignes: L3, connecte: UID, lectureKO: ko ? (u) => /vrm_crm_exclus/.test(u) : () => false }); const c = Fd.ctx; const envois = [];
      c.relaisSessionOwner = async () => true; c.compteOngletPourAuto = async () => UID; c.bleamCompte = async () => ({ msgVente: { actif: true, textes: ['Merci !'] } });
      c.prochainPasse = async () => 0; c.prudenceDe = async () => null; c.poserProchain = async () => true;
      c.ventesApresVente = async () => ({ ventes: [], litiges: new Set() });
      c.apresVenteAFaire = () => ({ actions: [{ tx: '77', conv: '432', item: '1', sorte: 'vente' }], memo: { init: 1, tx: {} } });
      c.acheteurAEviter = async () => null;
      c.interfaceVinted = async () => { envois.push(1); return { ok: true }; };
      let r = null; try { r = await c.apresVenteTickUn(); } catch (e) { r = { err: e.message }; }
      return { r, envois: envois.length, memo: (Fd.store.vrmBleamMemo || {})[UID] };
    };
    const y1 = await av([{ site: 'vinted', id: '666' }]), y2 = await av([], true);
    dit(y1.envois === 0 && y1.r && y1.r.saute === 'exclu', 'E8 après-vente : aucun message vers un membre exclu (noté « exclu », jamais rejoué)', JSON.stringify(y1.r));
    dit(y2.envois === 0 && y2.r && y2.r.saute === 'lecture', 'E8 liste pas lue : rien ce passage', JSON.stringify(y2.r));
  }

  // ── E9 — le message aux favoris, au geste ──
  {
    const fav = async (exclus) => {
      const L4 = {}; if (exclus) L4.vrm_crm_exclus = EXCL(exclus);
      const Fd = faireFond({ src: argSrc, lignes: L4, connecte: UID, vrm: (req) => (req.mode === 'favoris' ? { status: 200, body: { ok: true, uid: UID, travail: { itemId: '7003', recipientId: '555', initiator: 'favourite_item_notification', message: 'Bonjour !' } } } : { status: 200, body: { ok: true } }) });
      const c = Fd.ctx; c.gardeStricte = async () => null; c.bleamCompte = async () => null;
      let r = null; try { r = await c.executerMessageFavori(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { jeton: '11111111-2222-3333-4444-555555555555' }); } catch (e) { r = { err: e.message }; }
      return { r, ecrits: Fd.j.vinted.filter((v) => v.methode !== 'GET').length };
    };
    const z1 = await fav([{ site: 'vinted', id: '555' }]), z2 = await fav(null);
    dit(z1.r && z1.r.json && z1.r.json.resultat === 'ignore' && z1.r.json.raison === 'exclu' && z1.ecrits === 0, 'E9 message aux favoris AU GESTE : membre exclu ⇒ « ignore / exclu », aucune écriture chez Vinted', JSON.stringify(z1.r && z1.r.json));
    dit(!(z2.r && z2.r.json && /exclu/.test(String(z2.r.json.raison || ''))), 'E9 (témoin) membre non exclu : pas écarté par l’exclusion', JSON.stringify(z2.r && z2.r.json && z2.r.json.raison));
  }

  // ── E10 — la file serveur ──
  {
    const FF = await import(path.join(R, 'api/_lib/favoris-file.js'));
    const owner = 'o1', liste = [{ site: 'vinted', id: '901', compte: '111' }];
    const mk = () => { let d = FF.lancerFile(null, { owner, targets: [{ itemId: '1', recipientId: '901', notificationId: 'n1', initiator: 'favourite_item_notification' }, { itemId: '2', recipientId: '902', notificationId: 'n2', initiator: 'favourite_item_notification' }], message: 'Bonjour', intervalleMinutes: 0, maintenant: 1000 }).data; return d; };
    const sur = (uid) => { const d = mk(); const r = FF.reserverFile(d, { owner, maintenant: 2000, jeton: '11111111-2222-3333-4444-555555555555', suivi: '11111111-2222-3333-4444-555555555556', exclus: regle.exclusDuSite({ liste }, 'vinted', uid) }); return (r.data || d).groupes[owner].jobs.find((j) => j.recipientId === '901'); };
    const j1 = sur('111'), j2 = sur('222');
    dit(j1 && j1.etat === 'annule' && j1.raison === 'exclu' && j2 && j2.etat !== 'annule', 'E10 file serveur : exclu « sur ce compte » ⇒ retiré de la file de CE compte seulement', JSON.stringify([j1 && j1.etat, j2 && j2.etat]));
    const FV = fs.readFileSync(path.join(R, 'api/_lib/favoris.js'), 'utf8');
    dit(/exclusDuSite\(\{liste:ex\[0\]\?\.l\|\|\[\]\},'vinted',uid\)/.test(FV), 'E10 la route des favoris passe le compte de la file (`uid`) à la liste');
  }

  // ── E11 — la route (exclure / réintégrer) ──
  {
    const { creerCrmEbay } = await import(path.join(R, 'api/_lib/ebay-crm.js'));
    let ligne = null;
    const crm = creerCrmEbay({ fetcher: async () => ({ ok: false }), accessToken: async () => null, tradingCall: async () => null, apiOrigin: '', lireCommandes: async () => [],
      lireDonnee: async () => ligne, modifierDonnee: async (id, o, fn) => { const v = fn(ligne); if (v !== undefined) ligne = v; return true; } });
    await crm.exclure({ site: 'vinted', id: 'https://www.vinted.fr/member/4242-pseudo', confirme: true }, 'o1');
    await crm.exclure({ site: 'vinted', id: '4242', portee: '111', confirme: true }, 'o1');
    const bad = await crm.exclure({ site: 'vinted', id: '4242', portee: 'abc', confirme: true }, 'o1');
    const l1 = (ligne && ligne.liste) || [];
    dit(l1.length === 2 && l1.some((e) => e.compte === '111') && l1.some((e) => !e.compte) && bad.status === 400, 'E11 route : « tous » et « ce compte » enregistrés séparément ; une portée illisible refusée', JSON.stringify(l1));
    await crm.reintegrer({ site: 'vinted', id: '4242', portee: '111' }, 'o1');
    const l2 = (ligne && ligne.liste) || [];
    dit(l2.length === 1 && !l2[0].compte, 'E11 réintégrer « ce compte » retire celle-là seulement (réversible)', JSON.stringify(l2));
    const EB = fs.readFileSync(path.join(R, 'api/ebay.js'), 'utf8');
    dit(EB.indexOf("action === 'crmexclure'") > 0 && EB.indexOf("action === 'crmexclure'") < EB.indexOf("if (!keysReady()) { res.status(503).json({ ok: false, reason: 'no-key'"), 'E11 la route d’exclusion répond même sans les clés eBay');
  }

  // ── E12 — « Exclure » depuis le PANNEAU (une offre, un favori) : le vrai `exclureMembrePanneau` ──
  {
    // le faux VRM (route /api/ebay) répond la liste relue
    const vrmEbay = (e) => (/\/api\/ebay/.test(e.url) && e.corps && e.corps.action === 'crmexclure' ? { status: 200, body: { ok: true, exclus: [{ site: 'vinted', id: String(e.corps.id), ...(e.corps.portee ? { compte: e.corps.portee } : {}) }] } } : null);
    // monter() ne pose pas de faux VRM : la route /api/ebay est servie ici (fetch enveloppé, le reste va à la fausse base)
    const panV = async (o) => {
      const fx = monter({ offres: [UNE], exclus: o.exclusAvant || [] });
      const c = fx.ctx; const posts = [];
      c.ongletCarte = () => ({ url: 'https://www.vinted.fr/inbox' }); c.compteConnecte = async () => UID;
      if (o.favoris) c.apercuCarteFrais = async () => ({ ok: true, apercu: { tous: o.favoris } });
      c.liensFavorisNotif = async () => o.liens || null;
      const f0 = c.fetch;
      c.fetch = async (u, opts) => { if (/^https:\/\/vrm\.center\/api\/ebay/.test(String(u))) { const corps = JSON.parse(opts.body); posts.push(corps); const r = vrmEbay({ url: u, corps }); return { ok: true, status: 200, json: async () => r.body }; } return f0(u, opts); };
      let r = null; try { r = await c.exclureMembrePanneau(Object.assign({ confirme: true }, o.msg), { tab: { id: 1 } }); } catch (e) { r = { err: e.message }; }
      return { r, posts, store: fx.store, ctx: c };
    };
    let x = await panV({ msg: { source: 'offre', tx: '9001', oid: '7001', portee: 'tous', membre: '999' } });
    dit(x.r && x.r.ok && x.posts.length === 1 && x.posts[0].id === '501' && x.posts[0].site === 'vinted' && !x.posts[0].portee && x.posts[0].confirme === true, 'E12 panneau, une OFFRE : le membre est l’acheteur de CETTE conversation (501), jamais un numéro venu du panneau (999) ; « tous mes comptes »', JSON.stringify([x.r, x.posts]));
    dit(x.store.vrmExclusMembres && Array.isArray(x.store.vrmExclusMembres.l) && x.store.vrmExclusMembres.l.some((e) => e.id === '501'), 'E12 la liste relue remplace le cache : chaque moteur voit l’exclusion au geste suivant', JSON.stringify(x.store.vrmExclusMembres));
    { const mm = await x.ctx.membreExclu(UID, '501', 'offre_auto'); dit(mm === true, 'E12 … et le moteur d’offres le dit exclu aussitôt', String(mm)); }
    x = await panV({ msg: { source: 'offre', tx: '9001', oid: '7001', portee: 'compte' } });
    dit(x.r && x.r.ok && x.posts.length === 1 && x.posts[0].portee === UID, 'E12 « sur ce compte » : la portée est le compte de l’ONGLET', JSON.stringify(x.posts));
    x = await panV({ msg: { source: 'offre', tx: '9001', oid: '9999', portee: 'tous' } });
    dit(x.r && !x.r.ok && x.r.code === 'offre' && x.posts.length === 0, 'E12 une offre qui n’est plus en attente : rien n’est écrit', JSON.stringify(x.r));
    x = await panV({ msg: { source: 'offre', tx: '9001', oid: '7001' } });
    dit(x.r && !x.r.ok && x.r.code === 'portee' && x.posts.length === 0, 'E12 sans choix (tous / ce compte) : rien n’est écrit', JSON.stringify(x.r));
    const FAV = [{ id: 'n77', itemId: '444', pseudo: 'lea' }, { id: 'n78', itemId: '445', pseudo: 'max' }];
    const LIENS = new Map([['n77', 'vinted://messaging?item_id=444&user_id=7777'], ['n78', 'vinted://messaging?item_id=999&user_id=8888']]);
    x = await panV({ msg: { source: 'favori', favori: 'n77', portee: 'tous' }, favoris: FAV, liens: LIENS });
    dit(x.r && x.r.ok && x.posts.length === 1 && x.posts[0].id === '7777', 'E12 panneau, un FAVORI : le membre est le `user_id` du lien natif de SA notification (7777)', JSON.stringify([x.r, x.posts]));
    x = await panV({ msg: { source: 'favori', favori: 'n78', portee: 'tous' }, favoris: FAV, liens: LIENS });
    dit(x.r && !x.r.ok && x.r.code === 'identite' && x.posts.length === 0, 'E12 un lien dont l’article n’est PAS celui du favori : membre pas prouvé, rien n’est écrit (jamais le pseudo)', JSON.stringify(x.r));
    x = await panV({ msg: { source: 'favori', favori: 'n77', portee: 'tous' }, favoris: FAV, liens: null });
    dit(x.r && !x.r.ok && x.r.code === 'lecture' && x.posts.length === 0, 'E12 notifications pas relues : rien n’est écrit', JSON.stringify(x.r));
    const VB = fs.readFileSync(path.join(path.dirname(argSrc), 'vrm-badge.js'), 'utf8');
    dit(/action: 'exclureMembre', portee, confirme: true \}, m\)/.test(VB) && !/action: 'exclureMembre'(?![^\n]*source: 'membre')[^\n]*(membre|pseudo)\s*:/.test(VB) && /if \(!l\) return \{ ok: false, code: 'lecture'[^\n]*\n\s*const vu = l\.find\(\(m\) => m\.id === String\(msg\.membre \|\| ''\)\);\n\s*membre = vu \? String\(msg\.membre\) : '';/.test(fs.readFileSync(argSrc, 'utf8')), 'E12 le panneau n’envoie que la clé de la ligne (offre tx:oid, favori id) et SON choix — un numéro de membre seulement depuis la recherche (29 déc.), revérifié au fond parmi ceux qui ont mis un favori');
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-exclusion-membre : ${ok} verts, ${ko} rouges`);
  if (process.argv.includes('--prouve')) prouver();
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ E ' + (e && e.stack)); process.exitCode = 1; });

function prouver() {
  const MUT = [
    ['moteur d’offres', "if ((await membreExclu(uid, o.acheteur, 'offre_auto')) !== false) continue;"],
    ['contre-offre', "const ex = await membreExclu(uid, o && o.acheteur, 'contre_offre'); if (ex !== false) return"],
    ['agent (décision)', "if ((await membreExclu(uid, o.acheteur, 'agent_offre')) !== false) continue;"],
    ['agent (geste)', "if (ex !== false) { await agentNoter(uid, { id: du.id, geste: 'a_toi'"],
    ['relance des offres', "if ((await membreExclu(uid, x.l.acheteur, 'relance_offre')) !== false) continue;"],
    ['relances acheteurs', "if (mode !== 'clic') {\n    const fx"],
    ['réponses (décision)', "if ((await membreExclu(uid, f.opp, 'reponse_auto')) !== false) continue;"],
    ['réponses (geste)', "{ const ex = await membreExclu(uid, f && f.opp, 'reponse_auto'); if (ex === null)"],   // (28 déc.) le motif suit le code d'aujourd'hui (pas su ⇒ plus tard)
    ['après-vente', "{ const ex = await membreExclu(uid, c0 && c0.opp, 'apres_vente');"],
    ['favori au geste', "{const ex=await membreExclu(uid,body.recipientId,'favori',body&&body.nom);if(ex===null)"],   // (28 déc., lot exclus) + le pseudo de la tâche
    // E12 : le membre pris dans le panneau, ou un lien d'un autre article ⇒ rouge.
    ['panneau : acheteur de l’offre', "membre = /^\\d{1,20}$/.test(String(off.acheteur || '')) ? String(off.acheteur) : '';", "membre = String(msg.membre || off.acheteur || '');"],
    ['panneau : lien du favori', "const r = prof ? (prof.itemId === String(x.itemId) ? prof.userId : '')", "const r = prof ? prof.userId"],
    ['panneau : choix exigé', "if (portee === null) return { ok: false, code: 'portee'", "if (false) return { ok: false, code: 'portee'"],
  ];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'excl-'));
  let rouges = 0;
  for (const [nom, motif, rempl] of MUT) {
    if (!BG.includes(motif)) { console.log(`❌ mutation « ${nom} » : motif absent`); continue; }
    const muté = rempl != null ? BG.replace(motif, () => rempl) + '\n' : BG.replace(motif, /membreExclu\(/.test(motif) ? motif.replace(/membreExclu\(/, 'membreExcluMute(') : motif.replace("if (mode !== 'clic')", 'if (false)').replace('if (ex !== false)', 'if (false)'))
      + '\nasync function membreExcluMute() { return false; }\n';
    const p = path.join(dir, 'bg.js'); fs.writeFileSync(p, muté);
    let sortie = ''; try { sortie = cp.execFileSync(process.execPath, [__filename, '--src', p], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { sortie = String(e.stdout || ''); }
    const r = /❌/.test(sortie);
    if (r) rouges++;
    console.log(`${r ? '✅' : '❌'} mutation « ${nom} » retirée ⇒ ${r ? 'ROUGE' : 'toujours vert'}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${rouges === MUT.length ? '✅' : '❌'} --prouve : ${rouges}/${MUT.length} mutations attrapées`);
  if (rouges !== MUT.length) process.exitCode = 1;
}
