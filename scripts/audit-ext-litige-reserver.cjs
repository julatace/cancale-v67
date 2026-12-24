#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LITIGES, RÉSERVATION, COPIE DES RÉGLAGES — extension 5.805.0 (24 déc., décisions de Julien « Litiges et réservation »
//  puis « Copier les réglages »). On EXÉCUTE le vrai background.js (_fond-vm.cjs) et le vrai vrm-litige.js (pdf-lib embarqué) :
//   A1  le bloc <dossier-litige-regle> de src/dossierLitige.js est recopié TEL QUEL dans vrm-litige.js (--recopie)
//   A2  le bloc <gardes-auto-regle> de src/gardesAutomatismes.js est recopié TEL QUEL dans background.js (--recopie)
//   L1  litige de VENTE : carte « vente », réclamation, délai « — » (Vinted n'en écrit aucun : jamais une estimation),
//       l'annulation automatique dite pour ce qu'elle est, preuves (photo, dépôt daté, suivi, messages, bordereau), dossier
//   L2  litige d'ACHAT : aucun dossier de preuves ; SES photos, bordereau de retour, montant à revenir LU, suivi
//   L3  profil du compte pas lu ⇒ sens « pas su » ⇒ aucun dossier (jamais deviné)
//   L4  transaction finalisée (450) ⇒ litige clos, hors des cartes, compté
//   L5  le PDF : données sans rien de l'acheteur, pdf-lib + vrm-litige.js injectés, %PDF produit, « Date limite : non lue » ;
//       un achat ⇒ pas de dossier
//   R1  réserver sans forme apprise de SA main (seul « annuler » vu) ⇒ rien ne part (jamais deviné)
//   R2  forme apprise ⇒ PUT /api/v2/transactions/{tx}/reservation {"reserved":true} depuis la PAGE (aucun Authorization),
//       relu dans la conversation ⇒ « réservé », registre posé
//   R3  sans jeton de la page ⇒ aucun PUT
//   R4  relu « pas réservé » ⇒ jamais « réservé » (dit), registre posé quand même (les moteurs sautent : sens sûr)
//   R5  liste blanche : toute autre écriture refusée, rien ne part
//   R6  pas le compte de l'onglet au moment d'envoyer ⇒ rien ne part
//   R7  annuler : PUT {"reserved":false}, relu ⇒ registre retiré
//   M1  les moteurs sautent un article réservé : `annonceIndisponibleLue` (offres auto, contre-offres, favoris) ⇒ « reservee »,
//       registre illisible ⇒ « pas su » (arrêt) ; republication refusée avant toute écriture ; la baisse, le cycle et le
//       masquage passent par `reserveeDans` (le registre lu une fois, « pas su » ⇒ le passage s'arrête)
//   C1  copie : aperçu compte par compte, puis écriture ; copie juste (messages, cycle) ; jamais copiés : cadence, rythme du
//       cycle, stock par N°, compte précieux ; sans SA confirmation ⇒ rien
//   C2  lecture ratée au moment de copier ⇒ rien écrit
//  `--prouve` : chaque mutation doit rougir. `--src chemin` : un autre background.js (le code d'avant : rouge).
//  Données inventées (dépôt public).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const F_DOSSIER = path.join(RACINE, 'src', 'dossierLitige.js'), F_EXT_DOSSIER = path.join(RACINE, 'vinted-sync-extension', 'vrm-litige.js');
const F_GARDES = path.join(RACINE, 'src', 'gardesAutomatismes.js');
const F_PDFLIB = path.join(RACINE, 'vinted-sync-extension', 'pdf-lib.min.js');
const args = process.argv.slice(2);
const iSrc = args.indexOf('--src');
const BG0 = iSrc >= 0 ? path.resolve(args[iSrc + 1]) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const bloc = (t, nom) => { const D = `// <${nom}>`, F = `// </${nom}>`; const i = t.indexOf(D), j = t.indexOf(F); return i < 0 || j < 0 ? null : t.slice(i, j + F.length); };

if (args.includes('--recopie')) {
  const bd = bloc(fs.readFileSync(F_DOSSIER, 'utf8'), 'dossier-litige-regle'), ed = fs.readFileSync(F_EXT_DOSSIER, 'utf8');
  const bg0 = bloc(fs.readFileSync(F_GARDES, 'utf8'), 'gardes-auto-regle'), bgs = fs.readFileSync(BG0, 'utf8');
  if (!bd || !bloc(ed, 'dossier-litige-regle') || !bg0 || !bloc(bgs, 'gardes-auto-regle')) { console.log('❌ bloc introuvable'); process.exit(1); }
  fs.writeFileSync(F_EXT_DOSSIER, ed.replace(bloc(ed, 'dossier-litige-regle'), () => bd));
  fs.writeFileSync(BG0, bgs.replace(bloc(bgs, 'gardes-auto-regle'), () => bg0));
  console.log('✅ blocs <dossier-litige-regle> et <gardes-auto-regle> recopiés'); process.exit(0);
}

// Une mutation : [ancien, nouveau] (toutes les occurrences) ou une fonction (s) => s'.
const apres = (ancre, a, b) => (s) => { const i = s.indexOf(ancre); if (i < 0 || s.indexOf(a, i) < 0) return null; const k = s.indexOf(a, i); return s.slice(0, k) + b + s.slice(k + a.length); };
const MUTATIONS = {
  'porte-ouverte': (s) => { const a = "function ecritureReservationPermise(methode, adresse) { const m = String(methode || '').toUpperCase(), a = String(adresse || ''); return ECRITURES_RESERVATION.some((e) => e.m === m && e.re.test(a)); }";
    const b = "if (!/^\\/api\\/v2\\/transactions\\/[1-9]\\d{0,19}\\/reservation$/.test(adr) || !json || typeof json !== 'object' || Object.keys(json).join() !== 'reserved' || typeof json.reserved !== 'boolean') return { status: 0, ok: false, json: null, refuseePage: true, origine };";
    return s.includes(a) && s.includes(b) ? s.replace(a, 'function ecritureReservationPermise() { return true; }').replace(b, '') : null; },
  'sans-jeton-part': apres('async function vintedPageReservation(', "if (!csrf) return { status: 0, ok: false, json: null, sansJeton: true, origine };", "if (!csrf) csrf = 'x';"),
  'forme-devinee': ["if (o.reserved) out.reserver = out.reserver || f; else out.annuler = out.annuler || f;", "out.reserver = out.reserver || Object.assign({}, f, { valeur: true }); out.annuler = out.annuler || Object.assign({}, f, { valeur: false });"],
  'sans-relu': ["  if (relu === voulu) {\n    await poserReservation(", "  if (true) {\n    await poserReservation("],
  'registre-ignore': ["return !!(l && typeof l === 'object' && Object.values(l).some((e) => e && String(e.item) === id));", 'return false;'],
  'pas-su-passe': ["if (RESA === null) return 'reservation-pas-su';", "if (RESA === null) return '';"],
  'achat-dossier': ["return Object.assign(base, { dossier: false, photos,", "return Object.assign(base, { dossier: true, photos,"],
  'delai-estime': ["limite: null, annulationAuto:", "limite: new Date(Date.now() + 5 * 864e5).toISOString(), annulationAuto:"],
  'sens-devine': ["const sens = !pid ? 'pas-su' :", "const sens = !pid ? 'vente' :"],
  'acheteur-pdf': ["for (const x of convs) for (const m of x.messages) if (m.entity.user_id && L.pid && m.entity.user_id !== L.pid) { x.opp = m.entity.user_id; break; }", "for (const x of convs) { x.opp = ''; x.pseudo = String((cv && cv.login) || 'acheteur_banc'); }"],
  'copie-cadence': ['    const C = { bleam };', '    const C = { bleam, cadence: cadenceDe(m && m.vinted_cadence, src) };'],
  'copie-stock': ["const COPIE_SECTIONS_EXCLUES = Object.freeze(['stockAuto', 'precieux', 'sauvegarde', 'dressing']);", "const COPIE_SECTIONS_EXCLUES = Object.freeze(['sauvegarde', 'dressing']);"],
  'copie-rythme': ["if (s === 'cycle' && v && Bc.cycle) v.rythme = JSON.parse(JSON.stringify(Bc.cycle.rythme));", ''],
  'copie-sans-oui': ["if (!(msg && msg.confirme === true)) return { ok: false, code: 'confirmation', raison: 'Rien n’a changé : réponds « Copier » d’abord.' };", ''],
  'copie-lecture': apres("if (quoi === 'copier') {", "    const P = await srLirePourPlan();\n    if (!P) return { ok: false, code: 'lecture', raison: 'Tes réglages n’ont pas pu être relus : rien n’a changé.' };", "    const P = (await srLirePourPlan()) || { m: {}, favLus: {}, siens: new Set(['111', '222']) };"),
  'gardes-recopie': ["function gaReservee(it) {\n  const x = gaObj(it);\n  return !!x && (x.is_reserved === true || x.reserved === true || x.reservee === true);", "function gaReservee(it) {\n  const x = gaObj(it);\n  return false && !!x;"],
  'moteur-baisse': ["    if (reserveeDans(RESA, uid, it)) { raisons.reservee = (raisons.reservee || 0) + 1; continue; }\n", ''],
  'moteur-cycle': ["    if (reserveeDans(RESA, uid, it)) continue;\n    if (vendueAilleurs.has(String(it.id))) continue;", '    if (vendueAilleurs.has(String(it.id))) continue;'],
  'moteur-masquer': ["    plan.masquer = plan.masquer.filter((x) => !reserveeDans(RESA, uid, (dr.items || []).find((y) => y && String(y.id) === String(x)) || null, x)); }", '    }'],
  'repub-reservee': ["if (ind === 'reservee' || ind === 'reservation-pas-su') { noterDiag('recreer_' + ind.replace(/-/g, '_'));", "if (false) {"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ [ALRMC]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${r.status === 2 ? ' (' + (r.stdout || '').trim().slice(0, 200) + ')' : ''}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non vue(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations vues (rouges)`);
  process.exit(rates ? 1 : 0);
}
let BG = BG0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const M = MUTATIONS[mut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s0 = fs.readFileSync(BG0, 'utf8');
  const s1 = typeof M === 'function' ? M(s0) : (s0.includes(M[0]) ? s0.split(M[0]).join(M[1]) : null);
  if (!s1 || s1 === s0) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  BG = path.join(os.tmpdir(), `bg-litres-${mut}-${process.pid}.js`); fs.writeFileSync(BG, s1);
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}
const BGS = fs.readFileSync(BG, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 700) : '')); } };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } };

const UID = '111', AUTRE = '222', PID = '9001', ACHETEUR = '5555', PSEUDO = 'acheteur_banc';
const ACC = { vinted_user_id: UID, login: 'compte_a', domain: 'www.vinted.fr', access_token: 'jeton' };
const sender = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 };
const PHOTO = 'https://images1.vinted.net/t/banc/f800/annonce.jpeg';
const litige = (o) => ({ payload: { code: 0, complaint: Object.assign({ id: o.id, type: 'delivery', is_snad: false, escalated: false, seller_id: Number(o.vend), buyer_id: Number(o.ach),
  auto_cancellation_date: o.acd || null, user_msg_thread_id: o.conv || null, transaction_id: Number(o.tx), eligible_for_return_label: o.retour === undefined ? null : o.retour,
  user: { id: Number(o.ach), login: PSEUDO, anon_id: 'anon' }, message: 'La boîte est abîmée',
  photos: o.photos || [], estimated_release: { details: {}, total_price: { amount: '60.0', currency_code: 'EUR' }, total_estimated_refund: o.rembourse || null, total_estimated_release: null },
  complaint_order_items: [{ id: 1, item: { id: Number(o.item), title: o.titre, thumbnail_150x210: { url: PHOTO } }, reason: 'damaged', reason_text: o.raison || 'Article abîmé', returnable: true, order_item_id: 1 }] }, {}) } });
function lignesLitiges(extra = {}) {
  return Object.assign({
    [`harvest_${UID}_profile`]: { payload: { user: { id: Number(PID), login: 'compte_a' } } },
    // VENTE en réclamation (transaction 430), annulation automatique écrite, suivi, bordereau, conversation.
    [`harvest_${UID}_litige_501`]: litige({ id: 501, vend: PID, ach: ACHETEUR, tx: 7001, item: 91000001, titre: 'Nike Air Max 1 42', conv: 8001, acd: '2026-12-30T10:00:00Z' }),
    [`harvest_${UID}_txn_7001`]: { payload: { transaction: { id: 7001, status: 430, status_title: 'Transaction suspendue' } } },
    [`harvest_${UID}_suivi_7001`]: { tx: '7001', suivi: 'XS123456789FR', etapes: [{ code: 'DEPOSE', t: 'Colis déposé en point relais', at: '2026-12-10T09:30:00Z' }, { code: 'LIVRE', t: 'Colis livré', at: '2026-12-13T15:00:00Z' }] },
    [`harvest_${UID}_label_7001`]: { tx: '7001', pdfB64: 'JVBERi0x' },
    [`coffre_${UID}_91000001`]: { id: '91000001', photos: [PHOTO] },
    [`harvest_${UID}_conv_8001`]: { payload: { conversation: { id: 8001, opposite_user: { id: Number(ACHETEUR), login: PSEUDO }, transaction: { id: 7001 },
      messages: [{ entity: { body: 'Bonjour, la boîte est abîmée', user_id: Number(ACHETEUR) }, created_at_ts: 1765800000 }, { entity: { body: 'Je vous envoie des photos du colis', user_id: Number(PID) }, created_at_ts: 1765803600 }] } } },
    // ACHAT : il conteste (il est l'acheteur), retour initié (440), bordereau de retour reçu par e-mail.
    [`harvest_${UID}_litige_502`]: litige({ id: 502, vend: '7777', ach: PID, tx: 7002, item: 91000002, titre: 'Adidas Samba 41', retour: true, photos: [{ id: 1, url: 'https://images1.vinted.net/t/banc/f800/recu.jpeg' }], rembourse: { amount: '45.5', currency_code: 'EUR' } }),
    [`harvest_${UID}_txn_7002`]: { payload: { transaction: { id: 7002, status: 440, status_title: 'Retour initié' } } },
    [`email_bordretour_7002`]: { tx: '7002' },
    // CLOS : finalisée (450).
    [`harvest_${UID}_litige_503`]: litige({ id: 503, vend: PID, ach: ACHETEUR, tx: 7003, item: 91000003, titre: 'New Balance 550' }),
    [`harvest_${UID}_txn_7003`]: { payload: { transaction: { id: 7003, status: 450, status_title: 'Commande finalisée' } } },
  }, extra);
}
const monter = (o = {}) => {
  const f = faireFond({ src: BG, connecte: UID, comptes: o.comptes || [ACC, { vinted_user_id: AUTRE, login: 'compte_b', domain: 'www.vinted.fr', access_token: 'jeton' }], lignes: o.lignes || lignesLitiges(), store: o.store || {},
    lectureKO: o.lectureKO || (() => false), vinted: o.vinted || (() => ({ status: 404, body: {} })) });
  f.ctx.compteConnecte = async () => UID;
  const JETON = 'jeton-de-la-page-0123456789abcdef';
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (!o.sansJeton && q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  if (o.autreCompte) f.ctx.pageVintedPour = async () => ({ refus: 'autre-compte' });
  return f;
};
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');

(async () => {
  console.log('A — les règles recopiées');
  { const a = bloc(fs.readFileSync(F_DOSSIER, 'utf8'), 'dossier-litige-regle'), b = bloc(fs.readFileSync(F_EXT_DOSSIER, 'utf8'), 'dossier-litige-regle');
    dit(!!a && a === b, 'A1 <dossier-litige-regle> : src/dossierLitige.js ⇄ vrm-litige.js identiques');
    const g = bloc(fs.readFileSync(F_GARDES, 'utf8'), 'gardes-auto-regle'), h = bloc(BGS, 'gardes-auto-regle');
    dit(!!g && g === h, 'A2 <gardes-auto-regle> : src/gardesAutomatismes.js ⇄ background.js identiques'); }

  console.log('L — la carte du litige');
  let lus = null;
  await essai('L1', async () => {
    const f = monter();
    const r = f.ctx.litigesCarte ? await f.ctx.litigesCarte({}, sender) : null;
    lus = r;
    const v = r && (r.cartes || []).find((c) => c.id === '501');
    dit(v && v.sens === 'vente' && v.cas === 'litige' && v.dossier === true, 'L1 vente : carte « vente », réclamation, dossier', JSON.stringify(v));
    dit(v && v.limite === null && v.annulationAuto === '2026-12-30T10:00:00.000Z', 'L1b délai : « — » (aucun écrit par Vinted) ; l’annulation automatique dite pour ce qu’elle est', JSON.stringify(v && { l: v.limite, a: v.annulationAuto }));
    dit(v && v.preuves && v.preuves.photo === 'ok' && v.preuves.suivi === 'ok' && v.preuves.messages === 'ok' && v.preuves.bordereau === 'ok' && v.suivi && v.suivi.n === 2 && v.suivi.depot === Date.parse('2026-12-10T09:30:00Z') && v.messages === 2,
      'L1c preuves : photo de l’annonce, dépôt daté, suivi (2 étapes), messages (2), bordereau', JSON.stringify(v && { p: v.preuves, s: v.suivi, m: v.messages }));
    dit(!JSON.stringify(r).includes(PSEUDO) && !JSON.stringify(r).includes(ACHETEUR), 'L1d rien de l’acheteur dans la carte (ni pseudo ni identifiant)');
    dit(!f.j.vinted.length && !ecr(f).length, 'L1e lecture seule : aucune requête vers Vinted');
  });
  await essai('L2', async () => {
    const a = lus && (lus.cartes || []).find((c) => c.id === '502');
    dit(a && a.sens === 'achat' && a.cas === 'retour' && a.dossier === false, 'L2 achat : aucun dossier de preuves (il conteste)', JSON.stringify(a));
    dit(a && a.photos && a.photos.length === 1 && /recu\.jpeg$/.test(a.photos[0]) && a.retourBordereau === true && a.montant === 45.5 && a.retourPossible === true,
      'L2b ses photos, bordereau de retour, montant à revenir LU (45,5 €), retour possible', JSON.stringify(a));
  });
  await essai('L3', async () => {
    const lg = lignesLitiges(); delete lg[`harvest_${UID}_profile`];
    const f = monter({ lignes: lg });
    const r = await f.ctx.litigesCarte({}, sender);
    const v = r && (r.cartes || []).find((c) => c.id === '501');
    dit(v && v.sens === 'pas-su' && v.dossier === false && r.sensPasSu === true, 'L3 profil pas lu ⇒ sens « pas su », aucun dossier (jamais deviné)', JSON.stringify(v && { s: v.sens, d: v.dossier }));
  });
  await essai('L4', async () => {
    dit(lus && !(lus.cartes || []).some((c) => c.id === '503') && lus.clos === 1, 'L4 finalisée (450) ⇒ close, hors des cartes, comptée', JSON.stringify(lus && { ids: (lus.cartes || []).map((c) => c.id), clos: lus.clos }));
  });
  await essai('L5', async () => {
    const f = monter();
    const r = f.ctx.litigeDossierCarte ? await f.ctx.litigeDossierCarte({ id: '501' }, sender) : null;
    const inj = (f.j.fichiers || []).find((x) => x.files.includes('vrm-litige.js'));
    dit(r && r.ok && r.charge && inj && inj.files[0] === 'pdf-lib.min.js', 'L5 pdf-lib puis vrm-litige.js injectés dans l’onglet du panneau', JSON.stringify({ r: r && { ok: r.ok, charge: r.charge, code: r.code }, inj }));
    const d = r && r.data;
    dit(d && !JSON.stringify(d).includes(PSEUDO) && d.carte.limiteTexte === '' && d.frise && d.frise.etapes.length === 2, 'L5b les données : rien du pseudo de l’acheteur, aucun délai inventé, suivi daté (2 étapes)', JSON.stringify(d).slice(0, 400));
    // La règle de l'app, exécutée dans l'onglet (pdf-lib embarqué) : un vrai PDF.
    const ctx = vm.createContext({ atob: (s) => Buffer.from(String(s), 'base64').toString('binary'), btoa: (s) => Buffer.from(String(s), 'binary').toString('base64'), TextEncoder, TextDecoder, setTimeout, clearTimeout, console, Intl, Date });
    ctx.globalThis = ctx; ctx.self = ctx; ctx.window = ctx;
    vm.runInContext(fs.readFileSync(F_PDFLIB, 'utf8'), ctx, { filename: 'pdf-lib.min.js' });
    vm.runInContext(fs.readFileSync(F_EXT_DOSSIER, 'utf8'), ctx, { filename: 'vrm-litige.js' });
    const p = d && typeof ctx.__vrmDossierLitige === 'function' ? await ctx.__vrmDossierLitige(d) : null;
    const tete = p && p.octets ? Buffer.from(p.octets.slice(0, 5)).toString('latin1') : '';
    const ident = p && p.contenu ? Object.fromEntries(p.contenu.identite) : {};
    dit(p && p.ok && tete === '%PDF-' && /^dossier-litige-sans-numero-\d{4}-\d\d-\d\d\.pdf$/.test(p.nom), 'L5c le PDF est produit (%PDF-) par la règle de l’app', JSON.stringify({ ok: p && p.ok, tete, nom: p && p.nom }));
    dit(ident['Date limite'] === 'non lue' && ident['N° de transaction'] === '7001' && p.contenu.echanges && p.contenu.echanges.length === 2 && p.contenu.echanges[0].de === 'acheteur' && p.contenu.echanges[1].de === 'toi',
      'L5d « Date limite : non lue », la transaction, les échanges (l’acheteur / toi, jamais nommé)', JSON.stringify(p && p.contenu && p.contenu.echanges));
    const r2 = await f.ctx.litigeDossierCarte({ id: '502' }, sender);
    dit(r2 && r2.ok === false && r2.code === 'pas-de-dossier', 'L5e un achat ⇒ pas de dossier de preuves', JSON.stringify(r2));
  });

  console.log('R — réserver pour un acheteur');
  const CONV = '8002', TX = '7012', ITEM = '91000012';
  const lignesResa = (formes) => Object.assign({}, {
    [`harvest_${UID}_conv_${CONV}`]: { capturedAt: '2026-12-20T10:00:00Z', payload: { conversation: { id: Number(CONV), opposite_user: { id: Number(ACHETEUR), login: PSEUDO },
      transaction: { id: Number(TX), is_reserved: false, current_user_side: 'seller', available_actions: ['offer', 'reserve', 'sell'], item_id: Number(ITEM), item_title: 'Asics Gel 43' } } } },
  }, Object.fromEntries((formes || []).map((v, i) => [`harvest_${UID}_wreq_api_v2_transactions_id_reservation_${i}`, { method: 'PUT', path: `/api/v2/transactions/700${i}/reservation`, body: JSON.stringify({ reserved: v }) }])));
  const vintedResa = (etat, o = {}) => (e) => {
    if (e.methode === 'PUT' && e.chemin === `/api/v2/transactions/${TX}/reservation`) { try { const b = JSON.parse(e.corps); if (!o.ignore) etat.r = b.reserved; } catch (_) {} return { status: 200, body: {} }; }
    if (e.methode === 'GET' && e.chemin === `/api/v2/conversations/${CONV}`) return { status: 200, body: { conversation: { id: Number(CONV), transaction: { id: Number(TX), is_reserved: etat.r, current_user_side: 'seller' } } } };
    return { status: 404, body: {} };
  };
  await essai('R1', async () => {
    const etat = { r: false };
    const f = monter({ lignes: lignesResa([false]), vinted: vintedResa(etat) });
    const e = f.ctx.reserverCarte ? await f.ctx.reserverCarte({ quoi: 'etat', conv: CONV }, sender) : null;
    dit(e && e.ok && e.possible && e.peutReserver && e.pour === PSEUDO && e.formes.reserver === false && e.formes.annuler === true, 'R1 l’état : réservable, « pour {pseudo} », seule l’annulation est apprise', JSON.stringify(e));
    const r = await f.ctx.reserverCarte({ quoi: 'reserver', conv: CONV }, sender);
    dit(r && r.ok === false && r.code === 'pas-appris' && !ecr(f).length, 'R1b réserver sans forme vue de SA main ⇒ rien ne part (jamais deviné)', JSON.stringify(r) + ' ' + JSON.stringify(ecr(f)));
  });
  await essai('R2', async () => {
    const etat = { r: false };
    const f = monter({ lignes: lignesResa([true, false]), vinted: vintedResa(etat) });
    const r = await f.ctx.reserverCarte({ quoi: 'reserver', conv: CONV }, sender);
    const W = ecr(f);
    const sansAuth = W.length === 1 && W.every((x) => x.origine === 'page' && !Object.keys(x.entetes || {}).some((k) => /^authorization$/i.test(k)));
    dit(W.length === 1 && W[0].methode === 'PUT' && W[0].chemin === `/api/v2/transactions/${TX}/reservation` && W[0].corps === '{"reserved":true}' && sansAuth, 'R2 PUT {"reserved":true} depuis la PAGE, aucun Authorization', JSON.stringify(W));
    const R = f.store.vrmReservations;
    dit(r && r.ok === true && r.relu === true && r.reservee === true && R && R[UID] && R[UID][TX] && R[UID][TX].item === ITEM, 'R2b relu dans la conversation ⇒ « réservé », registre posé', JSON.stringify({ r, R }));
    const n = f.j.vinted.filter((x) => x.methode === 'GET' && x.chemin === `/api/v2/conversations/${CONV}`).length;
    dit(n === 1, 'R2c la conversation est RELUE après le PUT', n);
  });
  await essai('R3', async () => {
    const f = monter({ lignes: lignesResa([true]), vinted: vintedResa({ r: false }), sansJeton: true });
    const r = await f.ctx.reserverCarte({ quoi: 'reserver', conv: CONV }, sender);
    dit(r && r.ok === false && !ecr(f).length, 'R3 sans jeton de la page ⇒ aucun PUT', JSON.stringify(r));
  });
  await essai('R4', async () => {
    const etat = { r: false };
    const f = monter({ lignes: lignesResa([true]), vinted: vintedResa(etat, { ignore: true }) });
    const r = await f.ctx.reserverCarte({ quoi: 'reserver', conv: CONV }, sender);
    const R = f.store.vrmReservations;
    dit(r && r.ok === false && r.code === 'pas-relu' && R && R[UID] && R[UID][TX], 'R4 relu « pas réservé » ⇒ jamais « réservé » ; registre posé (les moteurs sautent : sens sûr)', JSON.stringify({ r, R }));
  });
  await essai('R5', async () => {
    const f = monter({ lignes: lignesResa([true]), vinted: vintedResa({ r: false }) });
    const essais = [['/api/v2/items/91000012/delete', { reserved: true }], [`/api/v2/transactions/${TX}/offers`, { reserved: true }], [`/api/v2/transactions/${TX}/reservation`, { reserved: true, x: 1 }], [`/api/v2/transactions/${TX}/reservation`, { reserved: 'oui' }]];
    const rs = f.ctx.vintedPageReservation ? await Promise.all(essais.map(([c, b]) => f.ctx.vintedPageReservation(ACC, c, b, {}))) : [];
    const permis = f.ctx.ecritureReservationPermise ? ['DELETE', 'POST', 'PATCH'].some((m) => f.ctx.ecritureReservationPermise(m, `/api/v2/transactions/${TX}/reservation`)) : true;
    dit(rs.length === essais.length && rs.every((x) => x && x.rienParti === true) && !permis && !ecr(f).length, 'R5 liste blanche : autre chemin, autre méthode, autre corps ⇒ rien ne part', JSON.stringify({ rs, permis, w: ecr(f) }));
  });
  await essai('R6', async () => {
    const f = monter({ lignes: lignesResa([true]), vinted: vintedResa({ r: false }), autreCompte: true });
    const r = await f.ctx.reserverCarte({ quoi: 'reserver', conv: CONV }, sender);
    dit(r && r.ok === false && !ecr(f).length, 'R6 l’onglet n’est pas sur ce compte au moment d’envoyer ⇒ rien ne part', JSON.stringify(r));
  });
  await essai('R7', async () => {
    const etat = { r: true };
    const lg = lignesResa([true, false]); lg[`harvest_${UID}_conv_${CONV}`].payload.conversation.transaction.is_reserved = true;
    const f = monter({ lignes: lg, vinted: vintedResa(etat), store: { vrmReservations: { [UID]: { [TX]: { item: ITEM, at: Date.now() - 50 * 3600000, pour: PSEUDO } } } } });
    const e = await f.ctx.reserverCarte({ quoi: 'etat', conv: CONV }, sender);
    dit(e && e.reservee === true && e.rappel === true, 'R7 réservé depuis plus de 48 h ⇒ rappel (dans le panneau)', JSON.stringify(e));
    const r = await f.ctx.reserverCarte({ quoi: 'annuler', conv: CONV }, sender);
    const W = ecr(f), R = f.store.vrmReservations || {};
    dit(r && r.ok && r.reservee === false && W.length === 1 && W[0].corps === '{"reserved":false}' && !(R[UID] && R[UID][TX]), 'R7b annuler : PUT {"reserved":false}, relu ⇒ registre retiré', JSON.stringify({ r, W, R }));
  });

  console.log('M — les moteurs sautent un article réservé');
  await essai('M1', async () => {
    const f = monter({ store: { vrmReservations: { [UID]: { [TX]: { item: ITEM, at: Date.now(), pour: PSEUDO } } } } });
    const a = await f.ctx.annonceIndisponibleLue(UID, ITEM), b = await f.ctx.annonceIndisponibleLue(UID, '91000099');
    dit(a === 'reservee' && b === '', 'M1 offres auto / contre-offres / favoris : `annonceIndisponibleLue` ⇒ « reservee » (registre), une autre annonce libre', JSON.stringify({ a, b }));
    const g0 = f.ctx.chrome.storage.local.get;
    f.ctx.chrome.storage.local.get = function (k, cb) { const ks = [].concat(k); if (ks.includes('vrmReservations')) throw new Error('stockage'); return g0.call(this, k, cb); };
    const c = await f.ctx.annonceIndisponibleLue(UID, '91000099');
    dit(c === 'reservation-pas-su', 'M1b registre illisible ⇒ « pas su » ⇒ le geste ne part pas', c);
    f.ctx.chrome.storage.local.get = g0;
    dit(f.ctx.reserveeDans && f.ctx.reserveeDans({}, UID, { id: 1, is_reserved: true }) === true && f.ctx.reserveeDans({}, UID, { id: 1, is_reserved: false }) === false, 'M1c `reserveeDans` : `is_reserved` LU chez Vinted (règle <gardes-auto-regle>)');
  });
  await essai('M2', async () => {
    const f = monter({ store: { vrmReservations: { [UID]: { [TX]: { item: ITEM, at: Date.now(), pour: PSEUDO } } } }, lignes: Object.assign(lignesLitiges(), { [`coffre_${UID}_${ITEM}`]: { id: ITEM, uid: UID, title: 'Asics Gel 43', price: 50, desc: 'Très bon état, boîte d’origine.', photos: [PHOTO] } }) });
    const r = f.ctx.recreerVinted ? await f.ctx.recreerVinted({ uid: UID, id: ITEM, confirme: true, titre: 'Asics Gel 43', prix: 50 }).catch((e) => ({ erreur: String(e && e.message) })) : null;
    dit(r && r.accepte === false && r.code === 'reservee' && !ecr(f).length && !(f.j.fichiers || []).length, 'M2 republication d’une annonce réservée ⇒ refusée avant toute écriture (jamais supprimée)', JSON.stringify(r) + ' ' + JSON.stringify(ecr(f)));
  });
  await essai('M3', async () => {
    // La baisse, le cycle et le masquage : le registre lu UNE fois avant la boucle (illisible ⇒ le passage s'arrête), puis
    // chaque annonce passée par `reserveeDans` — jugé sur le corps des trois fonctions du VRAI fichier.
    const corps = (nom) => { const i = BGS.indexOf(`async function ${nom}(`); if (i < 0) return ''; const j = BGS.indexOf('\nasync function ', i + 10), k = BGS.indexOf('\nfunction ', i + 10); return BGS.slice(i, Math.min(j < 0 ? Infinity : j, k < 0 ? Infinity : k)); };
    const juge = (c) => /const RESA = await reservationsLues\(\);[\s\S]{0,40}if \(RESA === null\) return \{[^}]*reservation-pas-su/.test(c) && /reserveeDans\(RESA, uid,/.test(c);
    const iC = BGS.indexOf('const precieuxCycle'), avantC = iC < 0 ? '' : BGS.slice(0, iC);
    const nomCycle = ((avantC.match(/\nasync function (\w+)\(/g) || []).pop() || '').replace(/^\nasync function |\($/g, '');
    dit(juge(corps('regleBaisseTickUn')), 'M3 baisse par règle : réservée sautée, registre illisible ⇒ arrêt');
    dit(nomCycle && juge(corps(nomCycle)), 'M3b cycle : réservée sautée, registre illisible ⇒ arrêt', nomCycle);
    dit(/const RESA = await reservationsLues\(\); if \(RESA === null\) return \{ lu: true, saute: 'reservation-pas-su' \};\s*plan\.masquer = plan\.masquer\.filter\(\(x\) => !reserveeDans\(RESA, uid,/.test(corps('masquerAilleursTickUn')), 'M3c masquer ailleurs : réservée jamais masquée, registre illisible ⇒ arrêt');
  });

  console.log('C — copier les réglages vers d’autres comptes');
  const lignesCopie = () => ({
    main: {},
    vrm_reglages_auto: { v: 1, rev: 4, cles: {
      vinted_cadence: { v: 1, comptes: { [UID]: { actionsHeure: 90, favorisHeure: 15, at: 1 }, [AUTRE]: { actionsHeure: 40, at: 1 } } },
      vinted_bleam: { v: 1, comptes: {
        [UID]: { msgVente: { actif: false, textes: ['Merci pour ton achat, envoi demain'] }, cycle: { actif: false, strategie: 'anti', rythme: { repub: { min: 20, max: 30 }, prix: { min: 20, max: 30 } } }, stockAuto: { actif: false, stock: { 12: 3 } }, precieux: { actif: true } },
        [AUTRE]: { cycle: { actif: false, strategie: 'anti', rythme: { repub: { min: 2, max: 3 }, prix: { min: 2, max: 3 } } }, stockAuto: { actif: false, stock: { 40: 2 } } } } },
      vinted_baisse_regle: { v: 1, comptes: { [UID]: { actif: false, pct: 10, jours: 14, at: 1 } } },
    } },
  });
  const appelC = (f, m) => f.envoyer(Object.assign({ from: 'vrm-badge', action: 'copieReglages' }, m), sender);
  await essai('C1', async () => {
    const f = monter({ lignes: lignesCopie() });
    const l = await appelC(f, { quoi: 'comptes' });
    dit(l && l.ok && l.source === UID && l.comptes.length === 1 && l.comptes[0].id === AUTRE, 'C1 les comptes cibles : les autres comptes reliés', JSON.stringify(l));
    const avant = JSON.stringify(f.lignes.vrm_reglages_auto);
    const a = await appelC(f, { quoi: 'apercu', cibles: [AUTRE] });
    const ch = (a && a.changements) || [];
    dit(a && a.ok && ch.length && ch.every((c) => c.compte === AUTRE) && ch.some((c) => c.section === 'msgVente') && ch.some((c) => c.section === 'baisse') && JSON.stringify(f.lignes.vrm_reglages_auto) === avant,
      'C1b l’aperçu, compte par compte (avant → après), rien écrit', JSON.stringify(ch.map((c) => c.cle + ':' + c.section + '@' + c.compte)));
    dit(!ch.some((c) => c.section === 'stockAuto' || c.section === 'precieux' || c.section === 'cadence' || c.cle === 'vinted_cadence'), 'C1c jamais dans l’aperçu : cadence, stock par N°, compte précieux');
    const n0 = await appelC(f, { quoi: 'copier', jeton: a.jeton });
    dit(n0 && n0.ok === false && JSON.stringify(f.lignes.vrm_reglages_auto) === avant, 'C1d sans SA confirmation ⇒ rien écrit', JSON.stringify(n0));
    const a2 = await appelC(f, { quoi: 'apercu', cibles: [AUTRE] });
    const w = await appelC(f, { quoi: 'copier', confirme: true, jeton: a2.jeton });
    const c = (f.lignes.vrm_reglages_auto || {}).cles || {};
    const b = ((c.vinted_bleam || {}).comptes || {})[AUTRE] || {};
    dit(w && w.ok && b.msgVente && JSON.stringify(b.msgVente.textes) === JSON.stringify(['Merci pour ton achat, envoi demain']) && ((c.vinted_baisse_regle || {}).comptes || {})[AUTRE] && c.vinted_baisse_regle.comptes[AUTRE].pct === 10,
      'C1e copie juste : messages d’après-vente et baisse par règle', JSON.stringify({ w, b: b.msgVente }));
    dit(b.cycle && b.cycle.rythme && b.cycle.rythme.repub.max === 3, 'C1f le rythme du cycle reste celui du compte cible', JSON.stringify(b.cycle && b.cycle.rythme));
    dit(b.stockAuto && JSON.stringify(b.stockAuto.stock) === JSON.stringify({ 40: 2 }) && !(b.precieux && b.precieux.actif) && JSON.stringify(c.vinted_cadence.comptes[AUTRE]) === JSON.stringify({ actionsHeure: 40, at: 1 }),
      'C1g jamais copiés : stock par N° (le sien reste), compte précieux, cadence (40/h reste 40/h)', JSON.stringify({ st: b.stockAuto, pr: b.precieux, cad: c.vinted_cadence && c.vinted_cadence.comptes[AUTRE] }));
    const s = ((c.vinted_bleam || {}).comptes || {})[UID] || {};
    dit(s.stockAuto && JSON.stringify(s.stockAuto.stock) === JSON.stringify({ 12: 3 }) && c.vinted_cadence.comptes[UID].actionsHeure === 90, 'C1h le compte source ne bouge pas');
  });
  await essai('C2', async () => {
    let ko = false;
    const f = monter({ lignes: lignesCopie(), lectureKO: (u) => ko && /vrm_reglages_auto|id=eq\.main/.test(decodeURIComponent(String(u))) });
    const a = await appelC(f, { quoi: 'apercu', cibles: [AUTRE] });
    const avant = JSON.stringify(f.lignes.vrm_reglages_auto);
    ko = true;
    const w = await appelC(f, { quoi: 'copier', confirme: true, jeton: a && a.jeton });
    dit(a && a.ok && w && w.ok === false && JSON.stringify(f.lignes.vrm_reglages_auto) === avant, 'C2 lecture ratée au moment de copier ⇒ rien écrit', JSON.stringify(w));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-ext-litige-reserver : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ exception ' + (e && e.stack)); process.exit(1); });
