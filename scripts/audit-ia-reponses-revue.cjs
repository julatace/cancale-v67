#!/usr/bin/env node
// audit-ia-reponses-revue — les défauts de la revue indépendante du 22 déc. sur « L'IA répond aux acheteurs », jugés en
// EXÉCUTANT le vrai background.js (scripts/_fond-vm.cjs), sur des données inventées (aucune ligne réelle).
//  V1 UN historique d'offres par transaction, EN BASE, partagé par les trois moteurs ; offre officielle de l'acheteur en
//     attente ⇒ les réponses ne touchent pas la conversation.
//  V2 Deux Chrome du même compte (la même base) : UNE réponse, jamais deux ; le journal est en base.
//  V3 Refus de la GARDE ⇒ à Julien au premier refus, jamais un nouvel essai ; une seule notification.
//  V5 La relance écrite par l'IA SEULEMENT pour une offre vraiment acceptée.
//  V6 Le fil relu AVANT le geste : s'il a répondu entre-temps ⇒ rien ne part ; fil pas relu ⇒ rien ne part.
//  V7 L'IA de Chrome dans l'extension : options de langue ; sans API ⇒ « absente » ; document hors écran ; IA en ligne.
//  V8 Autonomie : allumé ⇒ ça part ; une notification par conversation bloquée, avec le résumé.
// `--prouve` : chaque règle réaffaiblie ⇒ rouge (mutations du vrai fichier, lancées depuis une copie).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.resolve(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension/background.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const BG = fs.readFileSync(argSrc, 'utf8');
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };

const UID = '111', T = Date.now();
const msgA = (t, opp = 999) => ({ entity_type: 'message', entity: { user_id: opp, body: t } });
const offreV = (prix) => ({ entity_type: 'offer_message', entity: { user_id: 111, price: { amount: String(prix), currency_code: 'EUR' } } });
const offreA = (prix) => ({ entity_type: 'offer_request_message', created_at_ts: Math.floor(T / 1000), entity: { user_id: 999, status: 10, current: true, price: { amount: String(prix) }, offer_request_id: 9, transaction_id: 55 } });
const lignes = (sect, convs, extra = {}) => {
  const L = { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] }, vinted_annonce_numeros: { '7001': { min: '45' } } }, vinted_listing_dates: {},   // (27 déc., audit-envois-surs) une négociation automatique exige la garde « vendue ailleurs » que l'app publie
    ['harvest_' + UID + '_listings']: { capturedAt: new Date(T - 3600000).toISOString(), payload: { items: [{ id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }] } },
    ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((c) => ({ id: Number(c) })) } },
    vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: sect === undefined ? {} : { repondreAcheteurs: JSON.parse(JSON.stringify(sect)) } } } } } };
  for (const [c, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + c] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(c), opposite_user: { id: 999, login: x.login || 'lea_33' }, transaction: { id: x.tx || 55, item_id: x.item || 7001, is_bundle: x.lot === true }, messages: x.msgs } } };
  return Object.assign(L, extra);
};
const monter = (L, opts = {}) => {
  const Fd = faireFond({ src: argSrc, lignes: L, connecte: UID, notifications: true, langue: opts.langue || null });
  const barriere = opts.barriere || null;
  const gestes = [], c = Fd.ctx;
  c.garde = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false;
  c.compterAction = async () => ({ ok: true }); c.secuGeste = async () => null; c.compterLecture = async () => ({ ok: true });
  c.gardes = 0; c.gardePrixEcriture = async () => { c.gardes++; return opts.gardeKO ? { ok: false, code: 'garde-prix', garde: 'seuil', raison: 'x' } : { ok: true, ticket: 't' }; };
  c.prixAnnonceVintedC = async () => 6000;
  c.vintedPage = async (acc, meth, chemin) => { if (barriere) await barriere(); const k = String(chemin).match(/conversations\/(\d+)/); const Lc = k ? L['harvest_' + UID + '_conv_' + k[1]] : null; if (!Lc || opts.filKO) return { ok: false, status: 404 }; const cv = JSON.parse(JSON.stringify(Lc.payload.conversation)); if (opts.filApres) opts.filApres(cv); return { ok: true, status: 200, json: { conversation: cv } }; };
  c.interfaceVinted = async (acc, g, dd) => { gestes.push({ g, conv: dd.conv, texte: dd.texte, prix: dd.prix }); return { ok: true, status: 200, vu: true }; };
  if (opts.ia) c.LanguageModel = { availability: async (o) => { (c.dispo = c.dispo || []).push(o); return 'available'; }, create: async (o) => { (c.crees = c.crees || []).push(o); return { prompt: async (t, p) => opts.ia(t, p), destroy() {} }; } };
  return { Fd, gestes, c };
};
const tick = async (m, n = 1) => { for (let i = 0; i < n; i++) await m.c.raTick(UID); };
const J = async (m) => (await m.c.raJournal(UID)) || [];
const reel = { actif: true, allumeAt: 1, tours: 4 };       // autonomie : PAS de champ « essai » ⇒ ça part
const iaPrix = (t, o) => { if (o && o.responseConstraint && o.responseConstraint.properties && o.responseConstraint.properties.montant) return JSON.stringify({ montant: 0 }); const m = t.match(/EXACTLY "([^"]+)"/); /* (train ext 14) la consigne est en anglais (train ext 12) */ return JSON.stringify({ texte: m ? 'Bonjour, je peux descendre à ' + m[1] + ', ce sera presque mon minimum.' : 'Bonjour, oui elle est disponible.' }); };

(async () => {
  let m = monter(lignes(reel, { 87001: { msgs: [msgA('Bonjour, toujours dispo ?')] } }));
  await tick(m, 3);
  dit(m.gestes.filter((g) => g.g === 'message' && g.conv === '87001').length === 1, 'V8 allumé, sans « Essayer sans envoyer » ⇒ la réponse PART (une fois)', JSON.stringify({ g: m.gestes, j: await J(m) }));
  m = monter(lignes(undefined, { 87001: { msgs: [msgA('Toujours dispo ?')] } }));
  await tick(m, 2);
  dit(!m.gestes.length && !(await J(m)).length, 'V8 éteint par défaut ⇒ rien');

  m = monter(lignes(reel, { 87002: { tx: 56, msgs: [msgA('Dernier prix ?')] } }, { vrm_offres_hist_111: { v: 1, rev: 1, tx: { 56: { c: [{ c: 5000, at: T, par: 'palier' }], at: T } } } }), { ia: iaPrix });
  await tick(m, 4);
  dit(!m.gestes.some((g) => g.g === 'offre' && Math.round(g.prix * 100) >= 5000), 'V1 une offre déjà faite à 50 € par un autre moteur ⇒ jamais une offre à 50 € ou plus', JSON.stringify({ g: m.gestes, j: await J(m) }));
  m = monter(lignes(reel, { 87003: { tx: 57, msgs: [offreV(52), msgA('Dernier prix ?')] } }), { ia: iaPrix });
  await tick(m, 4);
  dit(!m.gestes.some((g) => g.g === 'offre' && Math.round(g.prix * 100) >= 5200), 'V1 une offre faite à la main dans le fil (52 €) ⇒ jamais une offre plus haute', JSON.stringify(m.gestes));
  m = monter(lignes(reel, { 87004: { tx: 58, msgs: [offreA(40), msgA('Vous acceptez ?')] } }), { ia: iaPrix });
  await tick(m, 3);
  dit(!m.gestes.length && !(await J(m)).some((e) => e.conv === '87004'), 'V1 une offre officielle de l’acheteur en attente ⇒ aucune décision des réponses (c’est le moteur des offres)', JSON.stringify(await J(m)));
  m = monter(lignes(reel, { 87005: { tx: 59, msgs: [msgA('Dernier prix ?')] } }), { ia: iaPrix });
  await tick(m, 4);
  const h5 = m.Fd.lignes.vrm_offres_hist_111;
  dit(m.gestes.some((g) => g.g === 'offre' && g.prix === 57) && h5 && h5.tx && h5.tx['59'] && h5.tx['59'].c.some((x) => x.c === 5700), 'V1 l’offre partie (57 €) est notée dans l’historique en base, par transaction', JSON.stringify({ g: m.gestes, h5 }));
  {
    const p = m.c.palierContreOffre({ prix: 60, mini: 45, achat: null, nArticles: 1, offre: 40, joues: [], reglages: { actif: true, remiseMax: 30, nb: 4 }, dejaC: [5300] });
    const p0 = m.c.palierContreOffre({ prix: 60, mini: 45, achat: null, nArticles: 1, offre: 40, joues: [], reglages: { actif: true, remiseMax: 30, nb: 4 } });
    dit(p0 && p && Math.round(p.prix * 100) < 5300 && p0.prix === 53 && p0.prix > p.prix, 'V1 palier des offres auto : une offre déjà faite à 53 € (le palier 1) ⇒ le palier proposé est plus bas, jamais le palier 1', JSON.stringify({ p0, p }));
  }

  {
    const L = lignes(reel, { 87006: { msgs: [msgA('Bonjour, toujours dispo ?')] } });
    // Le pire cas : les deux Chrome ont la même décision « prévue » et relisent le fil EN MÊME TEMPS (barrière), puis agissent.
    let arrives = 0, lacher = null; const tous = new Promise((r) => { lacher = r; });
    const barriere = async () => { arrives++; if (arrives >= 2) lacher(); await Promise.race([tous, new Promise((r) => setTimeout(r, 300))]); };
    const a = monter(L, { barriere }), b = monter(L, { barriere });
    await Promise.all([a.c.raTick(UID), b.c.raTick(UID)]);
    await tick(a, 2); await tick(b, 2);
    const n = a.gestes.concat(b.gestes).filter((g) => g.g === 'message' && g.conv === '87006').length;
    dit(n === 1, 'V2 deux Chrome du même compte (même base) ⇒ UNE réponse, jamais deux', JSON.stringify({ a: a.gestes, b: b.gestes }));
    dit(L.vrm_ra_111 && Array.isArray(L.vrm_ra_111.j) && L.vrm_ra_111.j.length >= 1, 'V2 le journal des réponses est EN BASE (ligne du compte), pas dans le navigateur', JSON.stringify(L.vrm_ra_111));
  }

  m = monter(lignes(reel, { 87007: { tx: 60, msgs: [msgA('Dernier prix ?')] } }), { ia: iaPrix, gardeKO: true });
  await tick(m, 8);
  const j7 = await J(m);
  dit(m.c.gardes === 1 && !m.gestes.some((g) => g.g === 'offre') && j7.some((e) => e.conv === '87007' && e.etat === 'au_vendeur' && e.raison === 'garde'), 'V3 refus de la garde ⇒ à Julien au PREMIER refus, jamais un nouvel essai (8 passages, 1 garde)', JSON.stringify({ gardes: m.c.gardes, j7 }));
  dit(m.Fd.j.notifs.filter((x) => /87007/.test(x.id)).length === 1, 'V3 une seule notification pour ce blocage', JSON.stringify(m.Fd.j.notifs));

  m = monter(lignes(reel, { 87008: { msgs: [msgA('Bonjour, toujours dispo ?')] } }), { filApres: (cv) => cv.messages.push({ entity_type: 'message', entity: { user_id: 111, body: 'Oui !' } }) });
  await tick(m, 3);
  dit(!m.gestes.length && (await J(m)).some((e) => e.conv === '87008' && e.etat === 'saute'), 'V6 il a répondu entre la décision et le geste (fil relu) ⇒ rien ne part', JSON.stringify(await J(m)));
  m = monter(lignes(reel, { 87009: { msgs: [msgA('Bonjour, toujours dispo ?')] } }), { filKO: true });
  await tick(m, 6);
  dit(!m.gestes.length, 'V6 capture plus vieille que la décision et fil pas relu ⇒ rien ne part', JSON.stringify(m.gestes));

  m = monter(lignes(reel, { 87010: { tx: 61, msgs: [msgA('Toujours dispo ?')], lot: true } }));
  await tick(m, 4);
  const n10 = m.Fd.j.notifs.filter((x) => /87010/.test(x.id));
  dit(n10.length === 1 && /lot/i.test(n10[0].message), 'V8 un lot (drapeau de la transaction) ⇒ à Julien, UNE notification avec le résumé (« Sujet : un lot »)', JSON.stringify(m.Fd.j.notifs));
  m = monter(lignes(reel, { 87011: { msgs: [msgA('Elle fait combien en longueur ?')] } }), { ia: () => JSON.stringify({ texte: 'Bonjour, je vérifie et je reviens vers toi.' }) });
  await tick(m, 4);
  dit(m.Fd.j.notifs.filter((x) => /87011/.test(x.id)).length === 1, 'V8 question sans fait ⇒ UNE notification au vendeur', JSON.stringify(m.Fd.j.notifs));

  // une notification par conversation, même appelée deux fois (deux Chrome, deux passages)
  m = monter(lignes(reel, {}));
  const p1 = await m.c.raPrevenir(UID, { conv: '87020' }, 'Sujet : un lot'), p2 = await m.c.raPrevenir(UID, { conv: '87020' }, 'Sujet : un lot');
  dit(p1 === true && p2 === false && m.Fd.j.notifs.filter((x) => /87020/.test(x.id)).length === 1, 'V8 raPrevenir : une seule notification par conversation (marquée en base avant)', JSON.stringify({ p1, p2, n: m.Fd.j.notifs }));
  // la RÉSERVATION dans l'historique, au geste (contreOffreAuto, le passage des trois moteurs) : 50 € déjà faite ⇒ 50 € refusée
  m = monter(lignes(reel, { 87021: { tx: 62, msgs: [msgA('Dernier prix ?')] } }, { vrm_offres_hist_111: { v: 1, rev: 1, tx: { 62: { c: [{ c: 5000, at: T, par: 'agent' }], at: T } } } }));
  const acc = { vinted_user_id: UID };
  const rA = await m.c.contreOffreAuto({ uid: UID, acc, o: { conv: '87021', tx: '62', item: '7001', acheteur: '9001', par: 'palier' }, prix: 50, messages: [] });
  const rB = await m.c.contreOffreAuto({ uid: UID, acc, o: { conv: '87021', tx: '62', item: '7001', acheteur: '9001', par: 'palier' }, prix: 48, messages: [] });
  dit(rA && rA.code === 'garde-prix' && rA.rienParti && rB && rB.ok === true && m.gestes.filter((g) => g.g === 'offre').length === 1 && m.gestes[0].prix === 48, 'V1 au geste : une offre à 50 € déjà faite (agent) ⇒ le palier à 50 € est refusé par la garde ; 48 € part et est notée', JSON.stringify({ rA, rB, g: m.gestes }));

  m = monter(lignes(reel, {}), { ia: () => JSON.stringify({ texte: 'Bonjour lea_33, ton offre est acceptée, tu peux finaliser sur Vinted.' }) });
  const lv = { motif: 'offre', sorteOffre: 'vendeur', offrePrix: 50, titre: 'Nike Dunk Low Panda', pseudo: 'lea_33', conv: '87012' };
  const tV = await m.c.raTexteRelance(UID, lv, 'fr');
  const tA = await m.c.raTexteRelance(UID, Object.assign({}, lv, { sorteOffre: 'acceptee' }), 'fr');
  dit(tV === null && typeof tA === 'string' && tA.length > 5, 'V5 offre seulement FAITE par le vendeur ⇒ pas de texte IA ; acceptée ⇒ texte IA', JSON.stringify({ tV, tA }));

  m = monter(lignes(reel, {}), { ia: iaPrix });
  await m.c.raEtatIA('de');
  const o7 = (m.c.dispo || [])[0] || {};
  dit(o7.expectedInputs && o7.expectedInputs[0].languages[0] === 'de' && o7.expectedOutputs && o7.expectedOutputs[0].languages[0] === 'de', 'V7 les options de langue (expectedInputs/Outputs) passées à Chrome, comme dans l’app', JSON.stringify(o7));
  m = monter(lignes(reel, {}));
  delete m.c.LanguageModel; m.c.chrome.offscreen = undefined;
  dit((await m.c.raEtatIA('fr')) === 'absente', 'V7 sans API dans le service worker ni document hors écran ⇒ « absente » (jamais un faux prêt)');
  m = monter(lignes(reel, {}));
  m.c.chrome.offscreen = { createDocument: async () => {} }; m.c.chrome.runtime.getContexts = async () => [];
  m.c.chrome.runtime.sendMessage = (msg, cb) => cb(msg.cible === 'vrm-ia-hors-ecran' && msg.quoi === 'etat' ? { etat: 'available' } : msg.quoi === 'demande' ? { ok: true, sortie: JSON.stringify({ texte: 'Bonjour, oui elle est disponible.' }) } : null);
  dit((await m.c.raEtatIA('fr')) === 'disponible', 'V7 pas d’API dans le service worker ⇒ le document hors écran (chrome.offscreen) répond');
  m = monter(lignes(reel, { 87013: { msgs: [msgA('Elle est en quel état ?')] } }));   // (27 déc.) une vraie question : « toujours dispo ? » ne demande plus rien à l'IA
  m.c.appelsEnLigne = [];
  m.c.raAppelEnLigne = async (corps) => { m.c.appelsEnLigne.push(corps); return corps.action === 'etat' ? { ok: true, actif: true, branche: true, illimite: true } : { ok: true, texte: JSON.stringify({ texte: 'Bonjour lea_33, oui, la Nike Dunk Low Panda est toujours disponible.' }) }; };
  await tick(m, 3);
  const dem = m.c.appelsEnLigne.find((x) => x.action === 'demande');
  dit(m.gestes.some((g) => g.conv === '87013' && /Nike Dunk Low Panda/.test(g.texte)) && dem && dem.article === 'conv:87013' && !('systeme' in dem), 'V7 abonné sans Chrome ⇒ la réponse par l’IA en ligne (article conv:<id>, aucune consigne envoyée)', JSON.stringify({ g: m.gestes, dem }));

  // ── LANGUE (Julien, 22 déc.) : par défaut celle du VENDEUR ; « S'adapter à la langue de l'acheteur » ⇒ la sienne ──
  {
    const it = 'Ciao, è ancora disponibile? Grazie mille';
    const iaL = (lg) => () => JSON.stringify({ texte: lg === 'it' ? 'Ciao lea_33, sì, la Nike Dunk Low Panda è ancora disponibile.' : lg === 'en' ? 'Hi lea_33, yes, the Nike Dunk Low Panda is still available.' : 'Bonjour lea_33, oui, la Nike Dunk Low Panda est toujours disponible.' });
    const mainL = (lg) => ({ main: { vinted_annonce_numeros: { '7001': { min: '45' } }, vrm_langue: lg } });
    let mm = monter(lignes(reel, { 87030: { msgs: [msgA(it)] } }, mainL('fr')), { ia: iaL('fr') });
    await tick(mm, 3);
    const jA = (await J(mm)).find((e) => e.conv === '87030');
    dit(jA && jA.langue === 'fr', 'LANGUE par défaut : un acheteur italien ⇒ la réponse dans la langue du VENDEUR (fr)', JSON.stringify(jA));
    mm = monter(lignes(Object.assign({}, reel, { langueAcheteur: true }), { 87031: { msgs: [msgA(it)] } }, mainL('fr')), { ia: iaL('it') });
    await tick(mm, 3);
    const jB = (await J(mm)).find((e) => e.conv === '87031');
    dit(jB && jB.langue === 'it' && mm.gestes.some((g) => g.conv === '87031' && /disponibile|in vendita/.test(g.texte)), '« S’adapter à la langue de l’acheteur » allumé ⇒ réponse en italien', JSON.stringify({ jB, g: mm.gestes }));
    mm = monter(lignes(Object.assign({}, reel, { langueAcheteur: true }), { 87032: { msgs: [msgA('Disponible ?')] } }, mainL('en')), { ia: iaL('en') });
    mm.c.LanguageDetector = { availability: async () => 'available', create: async () => ({ detect: async () => [{ detectedLanguage: 'it', confidence: 0.4 }] }) };
    await tick(mm, 3);
    const jC = (await J(mm)).find((e) => e.conv === '87032');
    dit(jC && jC.langue === 'en', 'allumé, détection douteuse (confiance 40 %) ⇒ langue du vendeur (en)', JSON.stringify(jC));
    mm = monter(lignes(Object.assign({}, reel, { langueAcheteur: true }), { 87034: { msgs: [msgA('Dispo ?')] } }, mainL('en')), { ia: iaL('it') });
    mm.c.LanguageDetector = { availability: async () => 'available', create: async () => ({ detect: async () => [{ detectedLanguage: 'it', confidence: 0.95 }] }) };
    await tick(mm, 3);
    const jD = (await J(mm)).find((e) => e.conv === '87034');
    dit(jD && jD.langue === 'it', 'allumé, détecteur de Chrome sûr (95 %, italien) ⇒ italien', JSON.stringify(jD));
    mm = monter(lignes(reel, { 87033: { tx: 63, msgs: [msgA('Toujours dispo ?')], lot: true } }, mainL('en')));
    await tick(mm, 3);
    const nE = mm.Fd.j.notifs.find((x) => /87033/.test(x.id));
    dit(nE && /hands over/.test(nE.titre) && /Topic: a bundle/.test(nE.message), 'un vendeur « en » voit la notification en anglais (titre et résumé)', JSON.stringify(mm.Fd.j.notifs));
  }

  // ── ACHETEURS À ÉVITER (Julien, 22 déc.) ──
  {
    const conv = (c, x) => ({ ['harvest_' + UID + '_conv_' + c]: { capturedAt: new Date(T - 86400000 * 30).toISOString(), payload: { conversation: { id: Number(c), opposite_user: { id: x.opp, login: 'x' }, transaction: { id: x.tx, item_id: 7001 }, messages: [] } } } });
    const lit = (tx) => ({ ['harvest_' + UID + '_litige_' + tx]: { payload: { transaction_id: String(tx) } } });
    // litige passé de CET acheteur (999) ⇒ aucune offre, à Julien, notification « prudence »
    let mm = monter(lignes(reel, { 87040: { tx: 70, msgs: [msgA('Dernier prix ?')] } }, Object.assign(conv(86000, { opp: 999, tx: 4401 }), lit(4401))), { ia: iaPrix });
    await tick(mm, 4);
    const jE = (await J(mm)).find((e) => e.conv === '87040');
    dit(!mm.gestes.some((g) => g.g === 'offre') && jE && jE.etat === 'au_vendeur' && jE.raison === 'eviter_litige' && mm.Fd.j.notifs.some((x) => /87040/.test(x.id) && /prudence : litige/.test(x.message)), 'ÉVITER un litige passé chez ce vendeur (identité exacte) ⇒ aucune offre automatique, à Julien une fois (« prudence : litige passé »)', JSON.stringify({ g: mm.gestes, jE, n: mm.Fd.j.notifs }));
    // litige d'un AUTRE acheteur (998) ⇒ rien ne bloque
    mm = monter(lignes(reel, { 87041: { tx: 71, msgs: [msgA('Dernier prix ?')] } }, Object.assign(conv(86001, { opp: 998, tx: 4402 }), lit(4402))), { ia: iaPrix });
    await tick(mm, 4);
    dit(mm.gestes.some((g) => g.g === 'offre' && g.prix === 57), 'ÉVITER : le litige d’un AUTRE acheteur ne bloque pas celui-ci (jamais par ressemblance)', JSON.stringify(mm.gestes));
    // note 3,2/5 sur 12 avis ⇒ aucune ; note non lue ⇒ normal ; « Ne plus éviter » ⇒ normal
    const noteL = (rep, rc) => { const L = lignes(reel, { 87042: { tx: 72, msgs: [msgA('Dernier prix ?')] } }); const cv = L['harvest_' + UID + '_conv_87042'].payload.conversation; if (rep != null) { cv.opposite_user.feedback_reputation = rep; cv.opposite_user.review_count = rc; } return L; };
    mm = monter(noteL(0.64, 12), { ia: iaPrix }); await tick(mm, 4);
    const jN = (await J(mm)).find((e) => e.conv === '87042');
    dit(!mm.gestes.some((g) => g.g === 'offre') && jN && jN.raison === 'eviter_note' && mm.Fd.j.notifs.some((x) => /note 3,2\/5/.test(x.message)), 'ÉVITER une note 3,2/5 (12 avis) sous le seuil 4,0 ⇒ aucune offre, « note 3,2/5 »', JSON.stringify({ g: mm.gestes, jN, n: mm.Fd.j.notifs }));
    mm = monter(noteL(null), { ia: iaPrix }); await tick(mm, 4);
    dit(mm.gestes.some((g) => g.g === 'offre' && g.prix === 57), 'ÉVITER : note non lue ⇒ comportement normal (on ne bloque pas)', JSON.stringify(mm.gestes));
    const Lp = noteL(0.64, 12); Lp.vrm_reglages_auto.cles.vinted_bleam.comptes[UID].repondreAcheteurs.eviter = { pardon: { 999: T } };
    mm = monter(Lp, { ia: iaPrix }); await tick(mm, 4);
    dit(mm.gestes.some((g) => g.g === 'offre' && g.prix === 57), 'ÉVITER : « Ne plus éviter » pour cet acheteur ⇒ comportement normal', JSON.stringify(mm.gestes));
    // le palier des offres automatiques passe par le même point (contreOffreAuto)
    mm = monter(lignes(reel, { 87043: { tx: 73, msgs: [] } }, Object.assign(conv(86002, { opp: 999, tx: 4403 }), lit(4403))));
    const rP = await mm.c.contreOffreAuto({ uid: UID, acc: { vinted_user_id: UID }, o: { conv: '87043', tx: '73', item: '7001', acheteur: '9001', par: 'palier' }, prix: 55, messages: [] });
    dit(rP && rP.rienParti && rP.eviter && !mm.gestes.length, 'ÉVITER : le palier des offres auto (contreOffreAuto) refuse aussi', JSON.stringify(rP));
  }

  // ── MESURES (Julien, 22 déc.) : seulement connues ; sinon demandées UNE fois, sa réponse retenue et resservie ──
  {
    const msgV = (t) => ({ entity_type: 'message', created_at_ts: Math.floor((T + 3600000) / 1000), entity: { user_id: 111, body: t } });
    const iaMes = (t) => { const m = /(\d{2}) cm/.exec(t.split('Message')[0] + t); return JSON.stringify({ texte: m ? 'Bonjour lea_33, elle mesure ' + m[1] + ' cm de longueur.' : 'Bonjour lea_33, elle mesure 31 cm de longueur.' }); };
    // absentes ⇒ « je vérifie » + UNE notification « Mesures demandées pour … »
    let mm = monter(lignes(reel, { 87050: { msgs: [msgA('Elle fait combien en longueur ?')] } }), { ia: iaMes });
    await tick(mm, 4);
    const nM = mm.Fd.j.notifs.filter((x) => /87050/.test(x.id));
    dit(nM.length === 1 && /Mesures demandées pour Nike Dunk Low Panda/.test(nM[0].message) && !mm.gestes.some((g) => /\d+ cm/.test(g.texte || '')), 'MESURES absentes ⇒ aucune mesure envoyée, UNE notification « Mesures demandées pour … : donne-les une fois »', JSON.stringify({ n: mm.Fd.j.notifs, g: mm.gestes }));
    // il répond lui-même « Longueur 30 cm » dans la conversation ⇒ retenu sur la fiche de l'article
    const L = mm.Fd.lignes;
    // l'ACHETEUR écrit une mesure (la sienne) : jamais retenue comme mesure de l'article
    L['harvest_' + UID + '_conv_87050'].payload.conversation.messages.push({ entity_type: 'message', created_at_ts: Math.floor((T + 1800000) / 1000), entity: { user_id: 999, body: 'Moi je fais 42 cm de tour de mollet' } });
    L['harvest_' + UID + '_conv_87050'].capturedAt = new Date(T + 1800000).toISOString();
    await tick(mm, 1);
    dit(!(L.vrm_mesures_111 && L.vrm_mesures_111.a && L.vrm_mesures_111.a['7001']), 'MESURES : une mesure écrite par l’ACHETEUR n’est jamais retenue', JSON.stringify(L.vrm_mesures_111));
    L['harvest_' + UID + '_conv_87050'].payload.conversation.messages.push(msgV('Longueur 30 cm, semelle 28 cm'));
    L['harvest_' + UID + '_conv_87050'].capturedAt = new Date(T + 7200000).toISOString();
    await tick(mm, 1);
    const st = L.vrm_mesures_111 && L.vrm_mesures_111.a && L.vrm_mesures_111.a['7001'];
    dit(st && /30 cm/.test(st.texte) && /28 cm/.test(st.texte), 'MESURES : sa réponse (« Longueur 30 cm, semelle 28 cm ») est rangée sur la fiche de l’article', JSON.stringify(L.vrm_mesures_111));
    // un acheteur suivant ⇒ réponse seule avec 30 cm ; une mesure inventée (31 cm) refusée
    const L2 = lignes(reel, { 87051: { msgs: [msgA('Vous avez les mesures ?')] } }, { vrm_mesures_111: { v: 1, rev: 1, a: { 7001: { texte: 'Longueur 30 cm · semelle 28 cm', at: T } } } });
    mm = monter(L2, { ia: () => JSON.stringify({ texte: 'Bonjour lea_33, elle fait 30 cm de longueur et 28 cm de semelle.' }) });
    await tick(mm, 3);
    dit(mm.gestes.some((g) => g.conv === '87051' && /30 cm/.test(g.texte)) && !mm.Fd.j.notifs.some((x) => /87051/.test(x.id)), 'MESURES retenues ⇒ resservies seules à l’acheteur suivant, sans déranger', JSON.stringify({ g: mm.gestes, n: mm.Fd.j.notifs }));
    const L3 = lignes(reel, { 87052: { msgs: [msgA('Vous avez les mesures ?')] } }, { vrm_mesures_111: { v: 1, rev: 1, a: { 7001: { texte: 'Longueur 30 cm', at: T } } } });
    mm = monter(L3, { ia: () => JSON.stringify({ texte: 'Bonjour lea_33, elle fait 31 cm de longueur.' }) });
    await tick(mm, 3);
    dit(!mm.gestes.some((g) => /31 cm/.test(g.texte || '')), 'MESURES : une mesure qui n’est pas dans les faits (31 cm) n’est jamais envoyée', JSON.stringify(mm.gestes));
  }

  // ── MESURE / TAILLE ≠ NÉGOCIATION (22 déc. soir, banc qualité IA) — 5 langues ──
  {
    const mq = monter(lignes(undefined, {})); const ty = (q) => mq.c.raType(q).type;
    const mesures = ['¿cuánto mide la plantilla interior?', 'Combien mesure la semelle intérieure ?', 'How long is the insole?', 'Quanto misura la soletta interna?', 'Wie lang ist die Innensohle?', 'Elle fait combien de cm de long ?'];
    const tailles = ['Elle taille comment ?', 'What size is it, does it run small?', '¿Qué talla es?', 'Che taglia è?', 'Welche Größe hat sie?'];
    const negos = ['Vous pouvez faire 40 € ?', 'Le prix est négociable ?', '¿cuánto cuesta?', 'Is the price negotiable?', 'Ultimo prezzo?', 'Letzter Preis?', 'Combien mesure la semelle, et tu fais un prix ?'];
    const mal = [...mesures.filter((q) => ty(q) !== 'mesures'), ...tailles.filter((q) => !['taille', 'coupe'].includes(ty(q))),   // (23 déc.) « run small » : la COUPE (jamais une négo)
      ...negos.filter((q) => ty(q) !== 'nego')];
    dit(!mal.length, 'MESURE/TAILLE : une question de mesure ou de taille n’est JAMAIS une négociation (5 langues) ; un vrai prix le reste', mal.map((q) => q + ' ⇒ ' + ty(q)).join(' | '));
    const d = mq.c.raDecider({ mode: 'auto', conv: '1', messages: [{ deMoi: false, texte: '¿cuánto mide la plantilla interior?' }], faits: mq.c.raFaits({ prixC: 6000 }), plancherC: 4000, reglage: mq.c.raReglage({ actif: true }), langueUi: 'fr' });
    dit(d.geste !== 'negocier' && !d.action, 'MESURE : « ¿cuánto mide la plantilla interior? » ne déclenche aucune contre-offre', JSON.stringify(d));
  }

  // ── APRÈS-VENTE (22 déc. soir) : le merci ne part JAMAIS vers un acheteur à éviter (note sous le seuil, litige passé) ──
  {
    const av = async (rep, rc, opts = {}) => {
      const conv = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: 87060, opposite_user: { id: 999, login: 'lea_33', feedback_reputation: rep, review_count: rc }, transaction: { id: 15000000001 }, messages: [] } } };
      const L = lignes(undefined, {}, { ['harvest_' + UID + '_conv_87060']: conv, ...(opts.litige ? { ['harvest_' + UID + '_litige_15000000001']: { payload: { transaction_id: 15000000001 } } } : {}) });
      const mm = monter(L); const c = mm.c; let parti = 0, memo = null;
      c.relaisSessionOwner = async () => true; c.compteOngletPourAuto = async () => UID; c.prochainPasse = async () => 0; c.poserProchain = async () => true; c.prudenceDe = async () => false;
      c.bleamCompte = async () => ({ msgFinalise: { actif: true, textes: ['Merci {username} !'] } });
      c.ventesApresVente = async () => ({ ventes: [{ tx: '15000000001', prouvee: true, conv: '87060', item: '7001', statut: 'Commande finalisée', code: '450', expedition: '' }], litiges: new Set() });
      c.lireMemoBleam = async () => JSON.parse(JSON.stringify(memo || { [UID]: { init: 1, tx: {} } })); c.poserMemoBleam = async (x) => { memo = x; return true; };
      c.relanceNoter = async () => true; c.relanceRetirer = async () => true; c.facturesEnvoyees = async () => new Set();
      c.messageAcheteurGeste = async () => { parti++; return { ok: true }; };
      const r = await c.apresVenteTickUn();
      return { r, parti, etat: memo && memo[UID] && memo[UID].tx['15000000001'] && memo[UID].tx['15000000001'].finalise };
    };
    const bas = await av('0.5', 12);          // 2,5/5 sur 12 avis
    dit(bas.parti === 0 && bas.r && bas.r.saute === 'eviter' && bas.etat === 'eviter', 'APRÈS-VENTE : le merci ne part pas vers un acheteur noté 2,5/5 (à éviter) — noté, jamais envoyé', JSON.stringify(bas));
    const lit = await av('1', 40, { litige: true });
    dit(lit.parti === 0 && lit.r && lit.r.raison === 'eviter_litige', 'APRÈS-VENTE : ni vers un acheteur avec un litige passé chez ce vendeur', JSON.stringify(lit));
    const bon = await av('0.96', 40);         // 4,8/5
    dit(bon.parti === 1, 'APRÈS-VENTE : un acheteur bien noté reçoit le merci (une fois)', JSON.stringify(bon));
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-ia-reponses-revue : ${ok} verts, ${ko} rouges`);
  if (process.argv.includes('--prouve')) prouver();
  process.exitCode = ko ? 1 : process.exitCode || 0;
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exitCode = 1; });

function prouver() {
  const M = {
    histPartage: ["    if (tous.length && !(prixC < Math.min(...tous))) { plusBas = true; return undefined; }", ''],
    filVendeur: ["    if (e.user_id == null || Number(e.user_id) === o) continue;", "    continue;"],
    offreAttente: ["      if (derniereOffreEnAttente(f.brut, f.opp, Date.parse(f.cap || '') || null)) continue;", ''],
    palierDeja: ["    if (!sousDeja(l[i])) continue;\n", ''],
    deuxChrome: ["if ((await raNoter(uid, { id: du.id, etat: 'envol', envolAt: Date.now() }, 'prevu')) !== true) return 0;", "await raNoter(uid, { id: du.id, etat: 'envol', envolAt: Date.now() });"],
    gardeUneFois: ["      if (r && r.code === 'garde-prix') { await raAJulien(", "      if (false) { await raAJulien("],
    relanceAcceptee: [" || ligne.sorteOffre !== 'acceptee') return null;", ') return null;'],
    filFrais: ["  if (f && Date.parse(f.cap || '') > Number(apres)) return f;", '  if (f) return f;'],
    filRepondu: ["if (!der || der.deMoi !== false || du.cle !== String(du.conv) + ':' + agEmpreinte(q) ||", "if (!der ||"],
    optionsLangue: ["let a = await api.availability(raOptionsLangue(langue));", 'let a = await api.availability();'],
    horsEcran: ["  const r = await raHorsEcran({ quoi: 'etat', options: raOptionsLangue(langue) });\n  return r && typeof r.etat === 'string' ? raEtatDe(r.etat) : 'absente';", "  return 'absente';"],
    uneNotif: ["    if (prev[conv]) { deja = true; return undefined; }", ''],
    enLigne: ["  if (await raEnLigneActive()) return await raTourEnLigne(systeme, texte, schema, article);", ''],
    autonomie: ['    essai: x.essai === true,', '    essai: x.essai !== false,'],
    lotDrapeau: ["lot: r.lot === true || r.lot === 'true',", 'lot: false,'],
    langueDefaut: ["  const langue = R0.langueAcheteur && RAC_LANGUES.includes(lgA) ? lgA : langueVendeur;", "  const langue = RAC_LANGUES.includes(lgA) ? lgA : langueVendeur;"],
    langueVendeur: ["    const langueV = memLu && RAC_LANGUES.includes(memLu.vrm_langue) ? memLu.vrm_langue : langueFond();", "    const langueV = 'fr';"],
    detectionSure: ["return b && Number(b.confidence) >= 0.8 &&", "return b &&"],
    mesuresRetenues: ["      { const mt = mesuresDonnees(journal, conv, f.messages); if (mt", "      { const mt = ''; if (mt"],
    mesuresFaits: ["  const desc = (typeof it.description === 'string' ? it.description : '') + (mesuresTexte ? '\\nMesures (données par le vendeur) : ' + mesuresTexte : '');", "  const desc = typeof it.description === 'string' ? it.description : '';"],
    mesuresSiens: ["(m) => m && m.deMoi === true && (m.at == null", "(m) => m && (m.at == null"],
    eviterLitige: ["  if (litige === true) return { raison: 'eviter_litige', note: null };", ''],
    eviterNote: ["Number(note.etoiles) < R.seuil) return", "Number(note.etoiles) < 0) return"],
    eviterIdentite: ["&data->payload->conversation->opposite_user->>id=eq.${opp}&select=", "&select="],
    eviterPardon: ["if (!R || !R.actif || !/^\\d{1,20}$/.test(String(opp || '')) || R.pardon[String(opp)]) return null;", "if (!R || !R.actif || !/^\\d{1,20}$/.test(String(opp || ''))) return null;"],
    mesureNego: ["  if (raQuestionMesure(q, n, cats)) return", "  if (false) return"],
    apresVenteEviter: ["    if (ev) { const m4 = (await lireMemoBleam()) || {};", "    if (false) { const m4 = (await lireMemoBleam()) || {};"],
    eviterChoke: ["  if (ev) return { ok: false, code: 'garde-prix', garde: 'acheteur-eviter',", "  if (false) return { ok: false, code: 'garde-prix', garde: 'acheteur-eviter',"],
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rar-mut-'));
  let rouges = 0;
  for (const [k, [a, b]] of Object.entries(M)) {
    const t = BG.split(a).join(b);
    if (t === BG) { console.log('❌ mutation ' + k + ' : motif introuvable'); continue; }
    const f = path.join(dir, k + '.js'); fs.writeFileSync(f, t);
    let code = 0; try { cp.execFileSync(process.execPath, [__filename, '--src', f], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    console.log((code ? '✅' : '❌') + ` mutation « ${k} » ⇒ ${code ? 'rouge' : 'reste vert'}`); if (code) rouges++;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`--prouve : ${rouges}/${Object.keys(M).length} mutations rouges`);
  if (rouges !== Object.keys(M).length) process.exitCode = 1;
}
