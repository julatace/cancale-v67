// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR DES OFFRES VINTED SOUS SES GARDES — défauts confirmés de l'audit des automatismes (14 déc.)
//  Exécute le VRAI `autoAccepterOffresUnPassage` / `offresTick` / `agentTick` de background.js
//  (scripts/_fond-vm.cjs : faux Vinted qui compte, fausse base à état). Chaque section porte un défaut :
//   A. (critique) contre-offre par paliers sur une paire vendue ailleurs / réservée / masquée ⇒ RIEN ne part.
//   B. une garde qui refuse AU GESTE (tour d'écriture, plafond) ⇒ l'offre reste prévue, jamais « traitée » ;
//      l'Agent VRM la remet « prévue » au lieu de « refusé ».
//   C. une relecture qui échoue (404) ⇒ reculée (pas rejouée chaque minute), comptée dans le budget de
//      lecture, et elle ne bloque plus les autres offres du compte.
//   D. la porte d'ouverture / moment calme n'empêche plus de PROGRAMMER l'offre ; offresTick programme seul
//      (mode ordinateur allumé, sans visite) au plus toutes les 2 à 4 min.
//   E. une contre-offre « incertaine » garde son palier et l'offre reste close.
//   F. le journal d'une acceptation « rester flexible » ne dit jamais « undefined ».
//  `--src <background.js>` : juger un autre arbre (code d'avant). `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const args = process.argv.slice(2);
const BG0 = cheminSource();
const MUTATIONS = {
  // G : le seuil de la règle générale repris sur le prix du moment.
  prixDuMoment: ["const sR = sansPrixMini({ prixC: await prixReference('vinted:' + String(o.item), pR), regle: reg.regle });", "const sR = sansPrixMini({ prixC: pR, regle: reg.regle });"],
  // H : une notification à chaque offre (ni regroupement, ni écart de 24 h).
  notifParOffre: ["let dire = Date.now() - derniere >= SANS_MINI_ECART_MS;", "let dire = true;"],
  // A : la garde « vendue ailleurs » redevient réservée à l'acceptation.
  contreGarde: ["      if (quoi === 'accept' || quoi === 'contre') {\n        const raison = offreGardeDit(", "      if (quoi === 'accept') {\n        const raison = offreGardeDit("],
  contreIndispo: ["if (quoi === 'accept' || quoi === 'contre') {   // (14 déc.) la contre-offre aussi", "if (quoi === 'accept') {   // (14 déc.) la contre-offre aussi"],
  // B : la garde refusée au geste redevient « traitée » (moteur), « refusé » (agent).
  gardeGesteMoteur: ['      if (refusDeGardeOffre(r)) {\n        pv[o.oid] = Object.assign(', '      if (false) {\n        pv[o.oid] = Object.assign('],
  gardeGesteAgent: ["    if (du.sorte === 'offre' && refusDeGardeOffre(r)) {", "    if (false) {"],
  gardeCodes: ["const CODES_GARDE_RIEN_PARTI = /^(tour|trop-d-actions|", "const CODES_GARDE_RIEN_PARTI = /^(trop-d-actions|"],
  // C : la relecture ratée redevient « break » sans recul ; la relecture hors budget.
  relectureRecul: ["        const essais = (Number(pv[o.oid] && pv[o.oid].essais) || 0) + 1;", "        break; const essais = (Number(pv[o.oid] && pv[o.oid].essais) || 0) + 1;"],
  relectureBudget: ["  if (uidL) { const cl = await compterLecture(uidL);", "  if (false) { const cl = await compterLecture(uidL);"],
  relectureAbandon: ["        if (essais > 4) {\n          st[o.oid] = Date.now();", "        if (essais > 400) {\n          st[o.oid] = Date.now();"],
  // D : la porte d'attente arrête de nouveau AVANT la programmation ; le minuteur ne programme plus ; ni n'espace.
  porteAvant: ["    if (porte0 && !porteAttente) return 0;", "    if (porte0) return 0;"],
  porteAuGeste: ["      if (porteAttente) { noterDiag('offre_auto_porte_' + porteAttente.quoi); break; }", ""],
  // (23 déc.) recalée sur le code d'aujourd'hui (les relances `raTick` passent au même minuteur) : la programmation retirée.
  minuteur: ["if (u0) { await agentTick(u0); await raTick(u0); await programmerOffresSiTemps(u0); } return; }", "if (u0) { await agentTick(u0); await raTick(u0); } return; }"],
  minuteurEspace: ["  if (prochain > t && prochain - t < 10 * 60000) return 0;", ""],
  // E : la contre-offre incertaine rend de nouveau son palier.
  incertain: ["        if (rc && rc.incertain) {\n          noterDiag('offre_auto_contre_incertain');", "        if (false) {\n          noterDiag('offre_auto_contre_incertain');"],
  // F : le journal reprend « ton mini » pour une acceptation « rester flexible ».
  journalFlexible: ["(${palier && palier.accepter ? `plancher", "(${false ? `plancher"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}
let BG = BG0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [a, b] = MUTATIONS[mut];
  const s = fs.readFileSync(BG0, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  // (23 déc.) la copie mutée va dans le dossier temporaire, JAMAIS dans vinted-sync-extension/ : en CI (audits en parallèle) elle entrait dans les zips refaits par audit-web-store.
  BG = path.join(require('os').tmpdir(), `.mut-${mut}-${process.pid}.js`);
  fs.writeFileSync(BG, s.replace(a, b));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 500) : '')); } };
const T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const chemin = (x) => String(x.chemin || x.url || x.path || '');
const methode = (x) => String(x.methode || x.method || '').toUpperCase();

// Le monde : un compte 111, une annonce 4242 à 100 € (mini 85), une offre de 70 € (paliers ⇒ contre-offre à 93 €).
function monde({ paliers = true, actif = false, garde, items, store = {}, plus = {}, nums, vinted, stubs = true, relire = false, regle = null, lignesPlus = {}, notifications = false } = {}) {
  const lignes = {
    main: { vinted_offres_auto: actif, vinted_offres_garde: garde !== undefined ? garde : { v: 1, at: T0, complet: true, items: [] },
      vinted_offres_paliers: Object.assign({ actif: paliers, paliers: [50, 80, 100], messages: [] }, plus),
      vinted_annonce_numeros: nums || { 4242: { numero: '12', accountId: '111', min: 85 } }, vinted_buyprice_by_num: {}, ...(regle ? { vrm_regle_prix: regle } : {}) },
    vinted_listing_dates: {},
    harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 600000), payload: { items: items || [{ id: 4242, title: 'Paire', price: { amount: '100.0' } }] } },
    ...lignesPlus,
  };
  const f = faireFond({ src: BG, connecte: '111', lignes, store, notifications, vinted: vinted || (() => ({ status: 200, body: { code: 0 } })) });
  let offres = [{ conv: '9001', prix: 70, tx: '777', oid: '901', item: '4242', pseudo: 'acheteuse', article: 'Paire' }];
  f.ctx.offresEnAttente = async () => offres.map((o) => Object.assign({ acheteur: '555', noteBrute: { rep: '0.96', rc: '40', cap: new Date().toISOString() } }, o));
  if (stubs) {
    if (!relire) f.ctx.relireOffre = async () => ({ etat: 'attend' });   // `relire` : le VRAI relireOffre (section C)
    f.ctx.secuGeste = async () => null;
    f.ctx.porteDiscretion = async () => null;
    f.ctx.prolongerVerrouStock = async () => true;
    f.ctx.delaiOffreMs = () => -60000;
  }
  f.journalTxt = [];
  const la = f.ctx.logActivity;
  f.ctx.logActivity = (t) => { f.journalTxt.push(String(t)); try { return la && la(t); } catch (_) { return undefined; } };
  f.poser = (l) => { offres = l; };
  return f;
}
const deux = async (f) => { await f.ctx.autoAccepterOffresUnPassage('111', 'v'); await f.ctx.autoAccepterOffresUnPassage('111', 'v'); };
const contreOffres = (f) => f.j.vinted.filter((x) => /\/transactions\/\d+\/offers$/.test(chemin(x)) && methode(x) === 'POST');
const ecritures = (f) => f.j.vinted.filter((x) => methode(x) !== 'GET');

(async () => {
  // ── A (critique) — la contre-offre automatique sur une paire vendue ailleurs, réservée ou masquée ──
  try {
    const t = monde();
    await deux(t);
    dit(contreOffres(t).length === 1, 'A · témoin : paire libre ⇒ la contre-offre du palier part (le monde est juste)', JSON.stringify(t.j.vinted.slice(-3)));
    const v = monde({ garde: { v: 1, at: T0, complet: true, items: ['4242'] } });
    await deux(v);
    dit(contreOffres(v).length === 0 && ecritures(v).length === 0, 'A · paire VENDUE AILLEURS (garde.items) ⇒ aucune contre-offre ne part', JSON.stringify(ecritures(v)));
    dit(v.journalTxt.some((x) => /contre-offre NON envoyée/.test(x) && /ailleurs/.test(x)), 'A · c’est dit au journal (contre-offre NON envoyée, vendue ailleurs)', JSON.stringify(v.journalTxt));
    const g = monde({ garde: { v: 1, at: T0 - 3 * 86400000, complet: true, items: [] } });
    await deux(g);
    dit(contreOffres(g).length === 0, 'A · garde PÉRIMÉE ⇒ aucune contre-offre (comme l’Agent VRM)', JSON.stringify(ecritures(g)));
    for (const [champ, mot] of [['is_reserved', 'réservée'], ['is_hidden', 'masquée']]) {
      const r = monde({ items: [{ id: 4242, title: 'Paire', price: { amount: '100.0' }, [champ]: true }] });
      await deux(r);
      dit(contreOffres(r).length === 0, `A · annonce ${mot} au dernier dressing ⇒ aucune contre-offre`, JSON.stringify(ecritures(r)));
    }
    const pv = (v.store.vrmOffresPrevues || {})['901'], fa = (v.store.vrmOffresFaites || {})['901'];
    dit(!fa, 'A · l’offre n’est pas notée « faite » (elle reste à lui)', JSON.stringify({ pv, fa }));
  } catch (e) { dit(false, 'A — exception', e && e.stack); }

  // ── B — une garde qui refuse AU GESTE (tour d'écriture, plafond de l'heure) : rien n'est parti, l'offre reste prévue ──
  try {
    for (const [nom, nums, refus] of [['acceptation', { 4242: { numero: '12', accountId: '111', min: 60 } }, false], ['refus', { 4242: { numero: '12', accountId: '111', refuse: 80 } }, true]]) {
      for (const code of ['tour', 'trop-d-actions']) {
        const f = monde({ actif: true, paliers: false, nums });
        f.ctx.compterAction = async () => (code === 'tour' ? { ok: false, code: 'tour', resteMs: 600000, tour: {} } : { ok: false, code: 'plafond' });
        const t = Date.now();
        await deux(f);
        const fa = (f.store.vrmOffresFaites || {})['901'], pv = (f.store.vrmOffresPrevues || {})['901'];
        dit(ecritures(f).length === 0, `B · ${nom}, garde « ${code} » au geste : rien n’est parti chez Vinted (témoin)`, JSON.stringify(ecritures(f)));
        dit(!fa && pv && pv.at > t, `B · ${nom}, garde « ${code} » au geste : l’offre reste PRÉVUE (reculée), jamais notée « traitée »`, JSON.stringify({ fa, pv }));
        if (code === 'tour') dit(pv && pv.at >= t + 600000 - 5000, `B · ${nom} : reculée d’au moins l’attente dite par la garde (10 min)`, JSON.stringify(pv));
        if (refus) {
          // La garde levée, l'offre part au passage suivant.
          f.ctx.compterAction = async () => ({ ok: true, at: Date.now() });
          const p2 = f.store.vrmOffresPrevues || {}; for (const k in p2) p2[k].at = Date.now() - 1000;
          await f.ctx.autoAccepterOffresUnPassage('111', 'v');
          dit(ecritures(f).length === 1, `B · ${nom} : la garde levée, l’offre part au passage suivant (une seule fois)`, JSON.stringify(ecritures(f)));
        }
      }
    }
    // L'Agent VRM : un geste dû refusé par la garde n'est ni « refusé » ni clos.
    const UID = '111';
    const entree = (geste) => ({ id: 'o:77', at: Date.now() - 20 * 60000, sorte: 'offre', conv: '4242', tx: '8888', oid: '77', ach: '9001', item: '5555', offre: 80, geste, raison: 'test', prix: geste === 'contre' ? 95 : null, palier: geste === 'contre' ? 0 : null, essai: false, etat: 'prevu', du: Date.now() - 1000 });
    for (const [geste, code] of [['accepter', 'tour'], ['refuser', 'trop-d-actions'], ['contre', 'tour']]) {
      const F = faireFond({ src: BG, lignes: {}, connecte: UID, store: { vrmAgentJournal: { [UID]: [entree(geste)] } } });
      const c = F.ctx, logs = [];
      c.secuRobotDit = async () => null; c.pauseCompteBloqueDit = async () => null; c.pauseVinted = async () => null;
      c.compteConnecte = async () => UID; c.porteDiscretion = async () => null; c.secuGeste = async () => null; c.facteurPrudence = async () => 1;
      c.prendreVerrouStock = async () => 'v'; c.prolongerVerrouStock = async () => true; c.lacherVerrouStock = async () => true;
      c.bleamCompte = async () => ({ agent: { actif: true, negocier: false, repondre: false, allumeAt: 0 } });
      c.precieuxBloque = async () => false; c.agentArrete = async () => null; c.agentArreter = async () => true;
      c.garde = async () => null; c.lireFreinRepub = async () => false; c.donneesInfosPage = async () => null;
      c.relireOffre = async () => ({ etat: 'attend' });
      c.offreAutoReglages = async () => ({ garde: { v: 1, at: Date.now(), complet: true, items: [] }, refusVersions: [], msgRefus: '' });
      c.annonceIndisponibleLue = async () => '';
      const refusGarde = { ok: false, code, attendreMs: 600000, error: 'garde' };
      c.repondreOffre = async () => refusGarde;
      c.contreOffreAuto = async () => refusGarde;
      c.logActivity = (t) => logs.push(String(t));
      const t = Date.now();
      await c.agentTick(UID);
      const j = (F.store.vrmAgentJournal[UID] || []).find((e) => e.id === 'o:77') || {};
      const fa = (F.store.vrmOffresFaites || {})['77'];
      dit(j.etat === 'prevu' && Number(j.du) >= t + 5 * 60000 - 5000 && !fa, `B · Agent VRM, ${geste} refusé par la garde « ${code} » au geste ⇒ redevient PRÉVU (plus tard), pas « faite »`, JSON.stringify({ etat: j.etat, du: j.du && j.du - t, fa }));
      dit(!logs.some((x) => /refusé\./.test(x)), `B · Agent VRM, ${geste} : jamais « — refusé. » au journal (rien n’a été refusé chez Vinted)`, JSON.stringify(logs));
      if (geste === 'contre') { const jt = (F.store.vrmContreOffres || {})['8888']; dit(!jt || !(jt.i || []).includes(0), 'B · Agent VRM, contre-offre : le palier est rendu', JSON.stringify(jt)); }
    }
  } catch (e) { dit(false, 'B — exception', e && e.stack); }

  // ── C — une relecture qui échoue (404) : reculée, comptée en lecture, et elle ne bloque plus les autres offres ──
  try {
    const convFil = (conv, oid, tx, prix, item) => ({ id: conv, opposite_user: { id: 555 }, transaction: { item_id: item }, messages: [{ entity_type: 'offer_request_message', created_at_ts: Math.floor(Date.now() / 1000), entity: { user_id: 555, current: true, status: 10, status_title: '', price: { amount: String(prix) }, transaction_id: tx, offer_request_id: oid } }] });
    const nums = { 4242: { numero: '12', accountId: '111', min: 60 }, 4343: { numero: '13', accountId: '111', min: 60 } };
    const items = [{ id: 4242, title: 'Paire', price: { amount: '100.0' } }, { id: 4343, title: 'Paire 2', price: { amount: '100.0' } }];
    const fil = (store = {}) => {
      const f = monde({ actif: true, paliers: false, nums, items, store, relire: true,
        vinted: (e) => {
          if (e.methode === 'GET' && /\/conversations\/9001$/.test(e.chemin)) return { status: 404, body: {} };
          if (e.methode === 'GET' && /\/conversations\/9002$/.test(e.chemin)) return { status: 200, body: { conversation: convFil('9002', 902, 778, 70, 4343) } };
          return { status: 200, body: { code: 0 } };
        } });
      f.poser([{ conv: '9001', prix: 70, tx: '777', oid: '901', item: '4242' }, { conv: '9002', prix: 70, tx: '778', oid: '902', item: '4343' }]);
      return f;
    };
    const f = fil();
    const gets = () => f.j.vinted.filter((x) => methode(x) === 'GET' && /\/conversations\/9001$/.test(chemin(x))).length;
    await deux(f);
    for (let i = 0; i < 30; i++) await f.ctx.autoAccepterOffresUnPassage('111', 'v');   // 30 passages (l'alarme de chaque minute)
    const acc902 = f.j.vinted.filter((x) => methode(x) !== 'GET' && /902/.test(chemin(x) + JSON.stringify(x.corps || ''))).length + (((f.store.vrmOffresFaites || {})['902']) ? 1 : 0);
    dit(gets() <= 2, `C · relecture 404 : au plus 2 relectures sur 30 passages (avant : une par passage)`, `GET=${gets()}`);
    dit(!!(f.store.vrmOffresFaites || {})['902'] && acc902 >= 1, 'C · la SECONDE offre du compte est traitée malgré la première illisible', JSON.stringify({ faites: f.store.vrmOffresFaites, ecr: ecritures(f).map(chemin) }));
    const pv1 = (f.store.vrmOffresPrevues || {})['901'];
    dit(pv1 && pv1.essais === 1 && pv1.at >= Date.now() + 4 * 60000, 'C · l’offre illisible est reculée (5 à 15 min), un essai compté', JSON.stringify(pv1));
    // 4 échecs de plus (l'heure prévue avancée chaque fois) ⇒ close, dite une fois.
    for (let i = 0; i < 6; i++) { const p = f.store.vrmOffresPrevues || {}; if (p['901']) p['901'].at = Date.now() - 1000; await f.ctx.autoAccepterOffresUnPassage('111', 'v'); }
    const dits = f.journalTxt.filter((x) => /illisible chez Vinted/.test(x));
    dit(!!(f.store.vrmOffresFaites || {})['901'] && !(f.store.vrmOffresPrevues || {})['901'] && dits.length === 1 && gets() === 5, 'C · au 5e échec : close dans le mémo, plus relue, dite UNE fois (« à toi »)', JSON.stringify({ gets: gets(), dits, pv: (f.store.vrmOffresPrevues || {})['901'] }));
    // Budget de lecture épuisé : aucune requête.
    const plein = Array.from({ length: 20 }, (_, i) => Date.now() - (i + 1) * 60000);
    const b = fil({ vrmLectures: { 111: plein, fil111: Array.from({ length: 40 }, (_, i) => Date.now() - (i + 1) * 60000), env111: Array.from({ length: 120 }, (_, i) => Date.now() - (i + 1) * 20000) } });   // 27 déc. : la relecture d'avant un envoi a SA réserve (120/h), hors des conversations
    await deux(b);
    const getsB = b.j.vinted.filter((x) => methode(x) === 'GET' && /\/conversations\//.test(chemin(x))).length;
    dit(getsB === 0 && ecritures(b).length === 0, 'C · réserve des relectures d’envoi épuisée (120/h) ⇒ la relecture ne part pas, aucun geste', `GET=${getsB}`);
    dit(((b.store.vrmOffresPrevues || {})['901'] || {}).at > Date.now() + 4 * 60000, 'C · budget épuisé : l’offre reculée de quelques minutes (pas rejouée chaque minute)', JSON.stringify(b.store.vrmOffresPrevues));
  } catch (e) { dit(false, 'C — exception', e && e.stack); }

  // ── D — l'offre est programmée même pendant l'attente d'ouverture / le moment calme, et sans visite ──
  try {
    const nums = { 4242: { numero: '12', accountId: '111', min: 60 } };
    for (const quoi of ['ouverture', 'calme']) {
      const f = monde({ actif: true, paliers: false, nums, relire: true,
        vinted: (e) => (e.methode === 'GET' && /\/conversations\/9001$/.test(e.chemin) ? { status: 200, body: { conversation: { id: '9001', opposite_user: { id: 555 }, transaction: { item_id: 4242 }, messages: [{ entity_type: 'offer_request_message', created_at_ts: Math.floor(Date.now() / 1000), entity: { user_id: 555, current: true, status: 10, status_title: '', price: { amount: '70' }, transaction_id: 777, offer_request_id: 901 } }] } } } : { status: 200, body: { code: 0 } }) });
      let fermee = true;
      f.ctx.porteDiscretion = async () => (fermee ? { ok: false, code: 'discretion', quoi, attendreMs: 240000, jusqua: Date.now() + 240000, error: 'attends' } : null);
      await f.ctx.autoAccepterOffresUnPassage('111', 'v');
      const pv = (f.store.vrmOffresPrevues || {})['901'];
      dit(!!pv && f.j.vinted.length === 0, `D · porte « ${quoi} » à la visite : l’offre est quand même PROGRAMMÉE, et aucune requête chez Vinted`, JSON.stringify({ pv, vinted: f.j.vinted }));
      if (pv) pv.at = Date.now() - 1000;
      await f.ctx.autoAccepterOffresUnPassage('111', 'v');
      dit(f.j.vinted.length === 0 && !(f.store.vrmOffresFaites || {})['901'], `D · porte « ${quoi} » encore fermée à l’échéance : ni relecture ni geste, l’offre reste prévue`, JSON.stringify(f.j.vinted));
      fermee = false;
      await f.ctx.autoAccepterOffresUnPassage('111', 'v');
      // (train 7, #2356) l'acceptation peut être suivie de SON message (une réponse dans la conversation) : le GESTE (accept) part une
      // fois, et rien d'autre qu'au plus ce message.
      const ecr = ecritures(f), acc = ecr.filter((x) => /\/offer_requests\/\d+\/accept$/.test(x.chemin || '')), autres = ecr.filter((x) => !acc.includes(x));
      dit(acc.length === 1 && autres.length <= 1 && autres.every((x) => x.methode === 'POST' && /\/conversations\/\d+\/replies$/.test(x.chemin || '')) && !!(f.store.vrmOffresFaites || {})['901'], `D · porte « ${quoi} » rouverte : le geste part, une fois`, JSON.stringify(ecritures(f)));
    }
    // Les arrêts durs arrêtent toujours tout (aucune programmation) : Tout arrêter.
    { const f = monde({ actif: true, paliers: false, nums });
      f.ctx.porteDiscretion = async () => ({ ok: false, code: 'tout-arrete', depuis: Date.now(), attendreMs: 0, error: 'arrêt' });
      await f.ctx.autoAccepterOffresUnPassage('111', 'v');
      dit(!(f.store.vrmOffresPrevues || {})['901'] && f.j.vinted.length === 0, 'D · témoin : « Tout arrêter » à l’entrée ⇒ rien n’est programmé, rien ne part', JSON.stringify(f.store.vrmOffresPrevues)); }
    // Mode ordinateur allumé : aucune visite, seul le minuteur de chaque minute (offresTick) tourne.
    { const f = monde({ actif: true, paliers: false, nums });
      let passages = 0; const vrai = f.ctx.autoAccepterOffres;
      f.ctx.autoAccepterOffres = async (u) => { passages++; return vrai(u); };
      f.ctx.agentTick = async () => 0;
      f.ctx.delaiOffreMs = () => 10 * 60000;   // l'échéance dans 10 min : rien de DÛ aux minutes suivantes
      await f.ctx.offresTick();
      const pv = (f.store.vrmOffresPrevues || {})['901'];
      dit(!!pv && passages === 1 && f.j.vinted.length === 0, 'D · sans visite : le minuteur PROGRAMME l’offre (moteur lancé, aucune requête)', JSON.stringify({ passages, pv }));
      await f.ctx.offresTick(); await f.ctx.offresTick();
      const prog = (f.store.vrmOffresProgAt || {}).at, t = Date.now();
      dit(passages === 1 && prog >= t + 2 * 60000 - 2000 && prog <= t + 4 * 60000 + 1000, 'D · le minuteur ne relance pas le moteur avant 2 à 4 min (au hasard)', JSON.stringify({ passages, dans: prog - t }));
    }
  } catch (e) { dit(false, 'D — exception', e && e.stack); }

  // ── E — une contre-offre « incertaine » : le palier reste noté, l'offre reste close, c'est dit ──
  try {
    const f = monde();
    const vraiIV = f.ctx.interfaceVinted;
    f.ctx.interfaceVinted = async (acc, quoi, x) => (quoi === 'offre' ? { ok: false, status: 0, incertain: true } : vraiIV(acc, quoi, x));
    await deux(f);
    const jt = (f.store.vrmContreOffres || {})['777'];
    dit(jt && (jt.i || []).includes(0), 'E · contre-offre incertaine : le palier 1 reste noté (jamais rejoué)', JSON.stringify(jt));
    dit(!!(f.store.vrmOffresFaites || {})['901'] && !(f.store.vrmOffresPrevues || {})['901'], 'E · l’offre reste close (pas reprogrammée)', JSON.stringify({ fa: f.store.vrmOffresFaites, pv: f.store.vrmOffresPrevues }));
    dit(f.journalTxt.some((x) => /peut-être partie/.test(x)), 'E · c’est dit au journal (« peut-être partie : regarde la conversation »)', JSON.stringify(f.journalTxt));
    // Une nouvelle offre de l'acheteur reçoit le palier SUIVANT (88 €), jamais le même (93 €).
    f.ctx.interfaceVinted = vraiIV;
    f.poser([{ conv: '9001', prix: 75, tx: '777', oid: '902', item: '4242', pseudo: 'acheteuse', article: 'Paire' }]);
    await deux(f);
    const px = contreOffres(f).map((x) => { try { const b = typeof x.corps === 'string' ? JSON.parse(x.corps) : (x.corps || {}); return Number(b.offer && b.offer.price); } catch (_) { return NaN; } });
    dit(px.length === 1 && px[0] === 88, 'E · la nouvelle offre de l’acheteur reçoit le palier suivant (88 €), pas le même (93 €)', JSON.stringify(px));
  } catch (e) { dit(false, 'E — exception', e && e.stack); }

  // ── G (23 déc., revue) — le PRIX DE RÉFÉRENCE : 100 €, règle 80 %, VRM l'a baissée à 85 € ; une offre de 70 € n'est JAMAIS
  //    acceptée (le seuil reste 80 €, pas 85 × 80 % = 68 €). Témoin : sans référence rangée, la même offre passe (68 €).
  try {
    const base = { actif: true, paliers: false, nums: { 4242: { numero: '12', accountId: '111' } }, regle: { v: 1, pct: 80 }, items: [{ id: 4242, title: 'Paire', price: { amount: '85.0' } }] };
    const accepte = (f) => f.j.vinted.some((r) => /offer_requests\/901\/accept$/.test(chemin(r)));
    const t = monde(base); await deux(t);
    dit(accepte(t), 'G · témoin : sans prix de référence rangé, 70 € ≥ 85 × 80 % (68 €) ⇒ acceptée');
    const g = monde({ ...base, lignesPlus: { vrm_prix_ref: { v: 1, refs: { 'vinted:4242': 10000 } } } }); await deux(g);
    const g1 = monde({ ...base, lignesPlus: { vrm_prix_ref: { v: 1, refs: { 'vinted:4242': 10000 } } } }); await g1.ctx.autoAccepterOffresUnPassage('111', 'v');
    const t1 = monde(base); await t1.ctx.autoAccepterOffresUnPassage('111', 'v');
    const pvG = (g1.store.vrmOffresPrevues || {})['901'], pvT = (t1.store.vrmOffresPrevues || {})['901'];
    dit(pvT && !pvG, 'G · la DÉCISION elle-même (avant la garde au geste) : rien de prévu pour 70 € (témoin sans référence : prévue)', JSON.stringify({ pvG, pvT }));
    dit(!accepte(g), 'G · le prix de référence (100 €, ligne synchronisée) tient le seuil à 80 € : l’offre de 70 € après la baisse n’est PAS acceptée', JSON.stringify(g.j.vinted.slice(-3)));
  } catch (e) { dit(false, 'G — exception', e && e.stack); }

  // ── H (23 déc., revue) — « pas de prix minimum » : UNE notification par ARTICLE, jamais une par offre ──
  try {
    const h = monde({ actif: true, paliers: false, nums: { 4242: { numero: '12', accountId: '111' } }, notifications: true });
    h.poser([{ conv: '9001', prix: 70, tx: '777', oid: '901', item: '4242', pseudo: 'a', article: 'Paire' }, { conv: '9002', prix: 72, tx: '778', oid: '902', item: '4242', pseudo: 'b', article: 'Paire' }]);
    await deux(h);
    h.poser([{ conv: '9003', prix: 60, tx: '779', oid: '903', item: '4242', pseudo: 'c', article: 'Paire' }, { conv: '9004', prix: 50, tx: '780', oid: '904', item: '4343', pseudo: 'd', article: 'Autre' }]);
    await deux(h);
    const n = (h.j.notifs || []).filter((x) => /^vrm-sansmini/.test(x.id));
    dit(n.length === 1 && !h.j.vinted.some((r) => /offer_requests\/90\d\/(accept|decline)$/.test(chemin(r))), 'H · 4 offres sur 2 articles sans protection : UNE notification (le 2e article attend le rappel groupé), rien d’accepté ni refusé', JSON.stringify(n));
  } catch (e) { dit(false, 'H — exception', e && e.stack); }

  // ── F — le journal d'une acceptation « rester flexible » sans prix mini : jamais « undefined » ──
  try {
    // (23 déc.) sans prix mini, SA règle générale (85 % de 100 €) est le plancher ; sans elle non plus, RIEN d'automatique.
    const f0 = monde({ nums: { 4242: { numero: '12', accountId: '111' } }, plus: { remiseMax: 15, flexible: { actif: true, ecart: 2 } } });
    f0.poser([{ conv: '9001', prix: 92, tx: '777', oid: '909', item: '4242', pseudo: 'acheteuse', article: 'Paire' }]);
    await deux(f0);
    dit(!f0.j.vinted.some((r) => /offer_requests\/909\/(accept|decline)$/.test(chemin(r))) && !contreOffres(f0).length, 'F0 · ni prix mini ni règle générale (même avec une marge de paliers) ⇒ ni acceptée, ni refusée, ni contre-offre', JSON.stringify(f0.j.vinted.slice(-3)));
    const f = monde({ nums: { 4242: { numero: '12', accountId: '111' } }, plus: { remiseMax: 15, flexible: { actif: true, ecart: 2 } }, regle: { v: 1, pct: 85 } });
    f.poser([{ conv: '9001', prix: 92, tx: '777', oid: '909', item: '4242', pseudo: 'acheteuse', article: 'Paire' }]);
    await deux(f);
    const acc = f.j.vinted.filter((r) => /offer_requests\/909\/accept$/.test(chemin(r)));
    const l = f.journalTxt.filter((x) => /acceptée automatiquement/.test(x));
    dit(acc.length === 1, 'F · témoin : 92 € pour un palier à 93 € (sans prix mini, règle générale 85 %, marge 15 %) ⇒ acceptée', JSON.stringify(f.j.vinted.slice(-3)));
    dit(l.length === 1 && !/undefined/.test(l[0]) && /plancher 85 €/.test(l[0]) && /marge flexible 2 €/.test(l[0]), 'F · le journal dit le plancher (85 €) et la marge flexible (2 €), jamais « undefined »', JSON.stringify(l));
    const g = monde({ plus: { flexible: { actif: true, ecart: 2 } } });   // mini 85 posé : l'offre de 92 € n'est pas « au-dessus de ton mini » par la règle ordinaire (éteinte)
    g.poser([{ conv: '9001', prix: 92, tx: '777', oid: '909', item: '4242', pseudo: 'acheteuse', article: 'Paire' }]);
    await deux(g);
    const lg = g.journalTxt.filter((x) => /acceptée automatiquement/.test(x));
    dit(lg.length === 1 && !/ton mini/.test(lg[0]) && /plancher 85 €/.test(lg[0]), 'F · avec un mini : la phrase dit le plancher de la marge, pas « ton mini »', JSON.stringify(lg));
  } catch (e) { dit(false, 'F — exception', e && e.stack); }

  console.log(`\n${ko ? '❌' : '✅'} audit-moteur-offres-gardes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
