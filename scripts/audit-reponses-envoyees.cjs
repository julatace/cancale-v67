#!/usr/bin/env node
// audit-reponses-envoyees — v18 (28 déc., Julien : « ça me faisait juste les propositions […] mais ça n'envoyait pas les messages » ;
// « un seul bouton pour tout, c'est marqué Répondre aux messages, ça répond à tous les messages »). Jugé en EXÉCUTANT le vrai
// background.js (scripts/_fond-vm.cjs), sur des données inventées (aucune ligne réelle) ; seules les requêtes vers Vinted sont simulées.
//  E1 Allumée : la réponse seule part par les REQUÊTES DE LA PAGE (POST …/conversations/{uuid}/replies), jamais par le formulaire
//     (qui ne s'ouvrait plus : « identité ») ; « fait » seulement quand la conversation RELUE porte le message.
//  E2 Refus de Vinted (400) ⇒ pas « fait », rendue au vendeur avec la raison (vinted_refuse).
//  E3 L'onglet sur un autre compte ⇒ rien n'est écrit.
//  S1 La série « Répondre aux messages », moteur ÉTEINT : chaque conversation qui attend reçoit UNE réponse, envoyée et relue ;
//     un prix n'est pas écrit (le moteur des offres) ; une conversation où il a parlé en dernier, ou un achat, n'est pas touchée.
//  S2 Un fait absent de l'annonce (longueur) ⇒ « je vérifie », sans aucun chiffre inventé.
//  S3 Le plafond de l'heure ⇒ elle s'arrête, le reste attend (jamais au-delà).
//  S4 Un refus de Vinted pendant la série ⇒ dit dans le résultat, avec sa raison ; les autres partent.
//  S5 « Arrêter » ⇒ ce qui n'est pas parti est annulé, rien ne part ensuite.
// `--src <fichier>` : juger un autre background.js (l'arbre d'avant). `--prouve` : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.resolve(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension/background.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };

const UID = '111', T = Date.now() - 120000;
const UU = (n) => `aaaaaaaa-bbbb-4ccc-8ddd-${String(n).padStart(12, '0')}`;
const msgA = (t, at = T) => ({ entity_type: 'message', created_at_ts: Math.floor(at / 1000), entity: { user_id: 999, body: t } });
const msgM = (t, at = T) => ({ entity_type: 'message', created_at_ts: Math.floor(at / 1000), entity: { user_id: 111, body: t } });
const ITEMS = [
  { id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] },
  { id: 7002, title: 'Adidas Samba OG', brand_title: 'Adidas', size_title: '40', status: 'Bon état', price: { amount: '55.0' }, photos: [{}] },
  { id: 7003, title: 'Veste Carhartt Detroit', brand_title: 'Carhartt', size_title: 'M', status: 'Très bon état', price: { amount: '80.0' }, photos: [{}] },
];
function lignes(sect, convs) {
  const L = { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] }, vinted_annonce_numeros: { 7001: { min: '45' } } }, vinted_listing_dates: {},
    ['harvest_' + UID + '_listings']: { capturedAt: new Date(T - 3600000).toISOString(), payload: { items: ITEMS } },
    ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((c) => ({ id: Number(c) })) } },
    vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: sect === undefined ? {} : { repondreAcheteurs: JSON.parse(JSON.stringify(sect)) } } } } } };
  for (const [c, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + c] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(c), ...(x.sansUuid ? {} : { uuid: UU(c) }), opposite_user: { id: 999, login: x.login || 'lea_33' }, ...(x.achat ? { current_user_side: 'buyer' } : {}), transaction: { id: x.tx || Number(c) + 1, item_id: x.item || 7001, is_bundle: false, ...(x.achat ? { current_user_side: 'buyer' } : { current_user_side: 'seller' }) }, messages: x.msgs } } };
  return L;
}
function monter(L, opts = {}) {
  const Fd = faireFond({ src: argSrc, lignes: L, connecte: UID, notifications: true });
  const c = Fd.ctx, ecrits = [], formulaire = [], ajoutes = {};
  c.garde = async () => null; c.gardeStricte = async () => null; c.gardeLecture = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1;
  c.precieuxBloque = async () => !!opts.precieux; c.secuGeste = async () => null; c.compterLecture = async () => ({ ok: true }); c.membreExclu = async () => false;
  let places = 0; c.compterAction = async () => { places++; return opts.plafond != null && places > opts.plafond ? { ok: false, code: 'plafond' } : { ok: true }; };
  if (opts.autreCompte) c.getStoredAccounts = async () => [UID, '222'].map((u) => ({ vinted_user_id: u, login: 'c' + u, domain: 'www.vinted.fr', access_token: 'jeton' }));   // les deux comptes sont dans VRM
  c.compteConnecte = async () => opts.autreCompte ? '222' : UID; c.activeUidForDomain = async () => opts.autreCompte ? '222' : UID; c.offresTick = async () => 0;
  const convDe = (k) => { const e = Object.entries(L).find(([id, v]) => id.startsWith('harvest_' + UID + '_conv_') && v.payload && v.payload.conversation && (String(v.payload.conversation.id) === k || v.payload.conversation.uuid === k)); return e ? e[1].payload.conversation : null; };
  c.vintedPage = async (acc, meth, chemin) => {
    const s = String(chemin);
    const m = s.match(/conversations\/([0-9a-f-]{36}|\d+)(?:$|\?)/);
    if (m) { const cv = convDe(m[1]); if (!cv) return { ok: false, status: 404 }; const x = JSON.parse(JSON.stringify(cv)); x.messages = x.messages.concat(ajoutes[String(cv.id)] || []); if (/messaging\/main/.test(s)) x.id = cv.uuid; return { ok: true, status: 200, json: { conversation: x } }; }
    return { ok: true, status: 200, json: {} };
  };
  c.vintedPageFavori = async (acc, adresse, corps) => {
    const m = String(adresse).match(/conversations\/([0-9a-f-]{36})\/replies$/), cv = m ? convDe(m[1]) : null;
    ecrits.push({ adresse, conv: cv ? String(cv.id) : '', texte: corps && corps.content });
    if (cv && opts.refus && opts.refus.includes(String(cv.id))) return { ok: false, status: 400, json: { message: 'refus' } };
    const id = 'm' + ecrits.length;
    if (cv) (ajoutes[String(cv.id)] = ajoutes[String(cv.id)] || []).push({ entity_type: 'message', id, created_at_ts: Math.floor(Date.now() / 1000), entity: { user_id: 111, body: corps.content } });
    return { ok: true, status: 200, json: { message: { id } } };
  };
  // Le formulaire : ce que la nouvelle messagerie faisait chez lui (mesuré le 28 déc. : `interface_message_rien_identite`).
  // Une OFFRE (contre-offre de VRM) : la requête de la page est jugée par ailleurs (audit des offres) ; ici on note le MONTANT envoyé.
  const offres = [];
  c.gardePrixEcriture = async () => ({ ok: true, ticket: 't' }); c.prixAnnonceVintedC = async () => 6000;
  c.interfaceVinted = async (acc, g, dd) => { if (g === 'offre') { offres.push({ conv: String(dd.conv), prix: Number(dd.prix) }); return { ok: true, status: 200, vu: true }; } formulaire.push({ g, conv: dd.conv, texte: dd.texte }); return { status: 0, ok: false, json: null, rienParti: true, sansPage: 'identite' }; };
  return { Fd, c, ecrits, formulaire, ajoutes, L, offres };
}
const tick = async (m, n = 1) => { for (let i = 0; i < n; i++) await m.c.raTick(UID); };
const J = async (m) => (await m.c.raJournal(UID)) || [];
const SENDER = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
const carte = (m, quoi) => m.c.raCarte({ quoi }, SENDER);
async function serie(m) {
  const r = await carte(m, 'serie');
  for (let i = 0; i < 200; i++) { const s = await m.c.raSerieLue(UID); if (s && s.etape !== 'prepare') break; await new Promise((ok) => setTimeout(ok, 5)); }
  return r;
}
const reel = { actif: true, allumeAt: 1, tours: 4 };

(async () => {
  // ── E1 la réponse SEULE (moteur allumé) part par la page ───────────────────────────────────────────────────────────────
  let m = monter(lignes(reel, { 88001: { msgs: [msgA('Bonjour, toujours dispo ?')] } }));
  await tick(m, 4);
  const j1 = await J(m);
  dit(m.ecrits.length === 1 && m.ecrits[0].conv === '88001' && /\/messaging\/main\/conversations\/[0-9a-f-]{36}\/replies$/.test(m.ecrits[0].adresse), 'E1 allumée : la réponse part par la requête de la page (POST …/replies), une fois', JSON.stringify({ e: m.ecrits, f: m.formulaire, j: j1 }));
  dit(!m.formulaire.length, 'E1 le formulaire (qui ne s’ouvrait plus) n’est pas utilisé quand l’uuid est connu', JSON.stringify(m.formulaire));
  dit(j1.some((e) => e.conv === '88001' && e.etat === 'fait'), 'E1 « fait » au journal (la conversation relue porte le message)', JSON.stringify(j1));
  m = monter(lignes(reel, { 88002: { msgs: [msgA('Bonjour, toujours dispo ?')] } }), { refus: ['88002'] });
  await tick(m, 4);
  const j2 = await J(m);
  dit(m.ecrits.length === 1 && !j2.some((e) => e.etat === 'fait') && j2.some((e) => e.conv === '88002' && e.raison === 'vinted_refuse'), 'E2 refus de Vinted (400) ⇒ pas « fait », rendue avec la raison', JSON.stringify(j2));
  m = monter(lignes(reel, { 88003: { msgs: [msgA('Bonjour, toujours dispo ?')] } }), { autreCompte: true });
  await tick(m, 4);
  dit(!m.ecrits.length && !(await J(m)).some((e) => e.etat === 'fait'), 'E3 l’onglet sur un autre compte ⇒ rien n’est écrit', JSON.stringify(m.ecrits));

  // ── S1 la série, moteur ÉTEINT (son toucher) ─────────────────────────────────────────────────────────────────────────
  const convs = {
    89001: { item: 7001, msgs: [msgA('Bonjour, toujours dispo ?')] },
    89002: { item: 7002, msgs: [msgM('Bonjour !', T - 60000), msgA('Merci, et c’est quelle taille ?')] },
    89003: { item: 7003, msgs: [msgA('Vous l’envoyez comment ?')] },
    89004: { item: 7001, msgs: [msgA('Toujours dispo ?', T - 60000), msgM('Oui !')] },          // il a parlé en dernier : rien n'attend
    89005: { item: 7002, msgs: [msgA('Dernier prix ?')] },                                      // un prix : le moteur des offres
    89007: { item: 7001, msgs: [msgA('Dernier prix ?')] },                                      // un prix, prix mini posé (45) : une offre de VRM + sa phrase
    89006: { item: 7003, achat: true, msgs: [msgA('Bonjour, je l’envoie demain.')] },            // ici il achète
  };
  m = monter(lignes(undefined, convs));
  await serie(m);
  await tick(m, 12);
  const sentS = m.ecrits.map((e) => e.conv).sort();
  const lu = await carte(m, 'lire');
  const st = lu && lu.serie;
  dit(JSON.stringify(sentS) === JSON.stringify(['89001', '89002', '89003', '89007']), 'S1 moteur éteint, SON toucher : les 4 conversations qui attendent reçoivent UNE réponse chacune', JSON.stringify({ sentS, e: m.ecrits, st, j: await J(m) }));
  dit(!sentS.includes('89004') && !sentS.includes('89006') && !sentS.includes('89005'), 'S1 rien pour : il a parlé en dernier, ici il achète, un prix SANS prix mini', JSON.stringify(sentS));
  dit(st && st.total === 4 && st.faites === 4 && st.restent === 0 && st.etape === 'fini', 'S1 l’état relu du journal : 4 / 4 envoyées, terminé', JSON.stringify(st));
  const o7 = m.offres.filter((x) => x.conv === '89007');
  dit(o7.length === 1 && o7[0].prix >= 45 && o7[0].prix < 60, 'N0 « Dernier prix ? » avec prix mini 45 € : UNE vraie offre de VRM, entre 45 € et 60 €', JSON.stringify({ o: m.offres, j: (await J(m)).filter((e) => e.conv === '89007') }));
  const t7 = (m.ecrits.find((x) => x.conv === '89007') || {}).texte || '';
  const mt7 = (t7.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(',', '.')));
  dit(o7.length === 1 && mt7.length && mt7.every((x) => x === o7[0].prix), 'N0 la phrase qui accompagne l’offre ne porte QUE le montant de la règle (posé par le code)', JSON.stringify({ t7, o: o7 }));
  dit(st && (st.rates || []).some((x) => x.conv === '89005' && x.raison === 'sans_plancher') && !(st.rates || []).some((x) => x.conv === '89004' || x.conv === '89006'), 'S1 un prix SANS prix mini : aucune offre, la raison dite (pas de prix mini)', JSON.stringify(st && st.rates));
  dit(!m.offres.some((x) => x.conv === '89005'), 'S1 sans prix mini : aucune offre envoyée', JSON.stringify(m.offres));
  dit(!m.formulaire.length, 'S1 aucun envoi par le formulaire', JSON.stringify(m.formulaire));
  dit(m.ecrits.filter((e) => e.conv !== '89007').every((e) => e.texte && !/\d+\s?(€|eur)/i.test(e.texte)), 'S1 aucun montant dans les réponses qui ne sont pas une offre', JSON.stringify(m.ecrits.map((e) => e.texte)));

  // ── N1–N4 la négociation par la règle de VRM (jamais l'IA), pendant SA série ─────────────────────────────────────────
  const nego = async (q, extra = {}, apres = null) => { const mm = monter(lignes(undefined, { 89801: { item: 7001, msgs: [msgA(q)] } }), extra); if (extra.vendue) mm.L.main.vinted_offres_garde.items = ['7001']; await serie(mm); if (apres) apres(mm); await tick(mm, 6); return { mm, s: (await carte(mm, 'lire')).serie, o: mm.offres.filter((x) => x.conv === '89801'), j: await J(mm) }; };
  let n1 = await nego('Je vous propose 50 €, ça vous va ?');
  dit(n1.o.length === 1 && n1.o[0].prix >= 50 && n1.o[0].prix < 60, 'N1 offre écrite à 50 € (prix mini 45) : la contre-offre de VRM, jamais sous 50 ni au prix', JSON.stringify({ o: n1.o, j: n1.j }));
  n1 = await nego('Je vous propose 30 € ?');
  dit(n1.o.length === 1 && n1.o[0].prix >= 45 && n1.o[0].prix < 60, 'N2 offre écrite à 30 € (sous le prix mini 45) : une contre-offre à 45 € ou plus, jamais dessous', JSON.stringify({ o: n1.o, j: n1.j }));
  n1 = await nego('Dernier prix ?', { vendue: true });
  dit(!n1.o.length && !n1.mm.ecrits.length && n1.s && n1.s.total === 0 && (n1.s.rates || []).some((x) => x.raison === 'dispo_pas_prouvee'), 'N3 article vendu ailleurs (garde) : rien n’est préparé, aucune offre, aucun message, la raison dite', JSON.stringify({ o: n1.o, s: n1.s }));
  n1 = await nego('Dernier prix ?', {}, (mm) => { mm.L.main.vinted_annonce_numeros['7001'] = { min: '59' }; });
  dit(!n1.o.some((x) => x.prix < 59), 'N4 prix mini relevé à 59 € après la préparation : le plancher RELU au geste, aucune offre dessous', JSON.stringify({ o: n1.o, j: n1.j }));

  // ── S2 un fait absent ⇒ « je vérifie », sans chiffre ─────────────────────────────────────────────────────────────────
  m = monter(lignes(undefined, { 89101: { item: 7003, msgs: [msgA('Elle fait combien en longueur ?')] } }));
  await serie(m);
  await tick(m, 4);
  dit(m.ecrits.length === 1 && !/\d/.test(m.ecrits[0].texte || '') && (m.ecrits[0].texte || '').length > 10, 'S2 longueur absente de l’annonce ⇒ une réponse partie, sans aucun chiffre inventé', JSON.stringify({ e: m.ecrits, j: await J(m) }));

  // ── S3 le plafond de l'heure ─────────────────────────────────────────────────────────────────────────────────────────
  m = monter(lignes(undefined, { 89201: { item: 7001, msgs: [msgA('Toujours dispo ?')] }, 89202: { item: 7002, msgs: [msgA('Toujours dispo ?')] }, 89203: { item: 7003, msgs: [msgA('Toujours dispo ?')] } }), { plafond: 2 });
  await serie(m);
  await tick(m, 10);
  const s3 = (await carte(m, 'lire')).serie;
  dit(m.ecrits.length === 2 && s3 && s3.faites === 2 && s3.restent === 1, 'S3 plafond atteint après 2 ⇒ 2 envoyées, la 3e attend (jamais au-delà)', JSON.stringify({ e: m.ecrits.length, s3 }));

  // ── S4 un refus pendant la série ─────────────────────────────────────────────────────────────────────────────────────
  m = monter(lignes(undefined, { 89301: { item: 7001, msgs: [msgA('Toujours dispo ?')] }, 89302: { item: 7002, msgs: [msgA('Toujours dispo ?')] } }), { refus: ['89302'] });
  await serie(m);
  await tick(m, 8);
  const s4 = (await carte(m, 'lire')).serie;
  dit(s4 && s4.faites === 1 && (s4.rates || []).some((x) => x.conv === '89302' && /refuse/.test(x.raison)), 'S4 un refus de Vinted ⇒ dit dans le résultat avec sa raison ; l’autre est partie', JSON.stringify(s4));

  // ── S5 « Arrêter » ───────────────────────────────────────────────────────────────────────────────────────────────────
  m = monter(lignes(undefined, { 89401: { item: 7001, msgs: [msgA('Toujours dispo ?')] }, 89402: { item: 7002, msgs: [msgA('Toujours dispo ?')] } }));
  await serie(m);
  await carte(m, 'serie_fermer');
  await tick(m, 6);
  dit(!m.ecrits.length && (await J(m)).filter((e) => e.etat === 'annule').length === 2, 'S5 « Arrêter » avant l’envoi ⇒ les 2 annulées, rien ne part', JSON.stringify({ e: m.ecrits, j: await J(m) }));

  // ── L1 « S'adapter à la langue de l'acheteur » allumé ⇒ SA langue (éteint par défaut : décision de Julien du 22 déc., jugée en L0) ─────────────────────────────────────────────────────
  const LG = { 89501: ['È ancora disponibile?', /\b(sì|ancora|disponibil\w*|ciao|grazie)\b/i], 89502: ['¿Sigue disponible?', /(sí|todavía|disponible|hola|gracias)/i], 89503: ['Ist der noch verfügbar?', /\b(ja|noch|verfügbar|hallo|danke)\b/i], 89504: ['Is it still available?', /\b(yes|still|available|thanks)\b/i] };
  m = monter(lignes({ actif: false, langueAcheteur: true }, Object.fromEntries(Object.entries(LG).map(([c, [q]], i) => [c, { item: ITEMS[i % 3].id, msgs: [msgA(q)] }]))));
  await serie(m);
  await tick(m, 12);
  for (const [c, [q, mot]] of Object.entries(LG)) { const e = m.ecrits.find((x) => x.conv === c); dit(e && mot.test(e.texte) && !/\b(bonjour|toujours|oui|merci)\b/i.test(e.texte), `L1 « ${q} » ⇒ réponse dans SA langue`, JSON.stringify(e)); }
  // ── L0 réglage éteint (le défaut, décision du 22 déc.) ⇒ la langue du VENDEUR, jamais devinée ──
  m = monter(lignes(undefined, { 89551: { item: 7001, msgs: [msgA('È ancora disponibile?')] } }));
  await serie(m); await tick(m, 4);
  dit(m.ecrits.length === 1 && /\b(oui|toujours|disponible)\b/i.test(m.ecrits[0].texte), 'L0 « S’adapter à la langue de l’acheteur » éteint ⇒ la langue du vendeur (sa décision du 22 déc.)', JSON.stringify(m.ecrits));
  // ── L2 « Perfetto, grazie ! » après la livraison : rien à répondre dans la série ; proposé (dans SA langue) dans la conversation ──
  m = monter(lignes({ langueAcheteur: true }, { 89601: { item: 7001, msgs: [msgM('Grazie per l’acquisto!', T - 60000), msgA('Perfetto, grazie !')] } }));
  await serie(m);
  await tick(m, 4);
  const s6 = (await carte(m, 'lire')).serie;
  dit(!m.ecrits.length && s6 && (s6.rates || []).some((x) => x.conv === '89601' && x.raison === 'accuse'), 'L2 un simple « Perfetto, grazie ! » ⇒ aucune réponse envoyée, dit « juste un merci »', JSON.stringify({ e: m.ecrits, s6 }));
  const p6 = await m.c.raProposer(UID, '89601', { langueAcheteur: true });
  dit(p6 && p6.texte && !/merci|bonjour/i.test(p6.texte) && /grazie|ciao|buona/i.test(p6.texte), 'L2 dans la conversation, la réponse proposée est en italien (jamais « Merci »)', JSON.stringify(p6));
  // ── L3 jamais deux réponses au même message ─────────────────────────────────────────────────────────────────────────
  m = monter(lignes(undefined, { 89701: { item: 7001, msgs: [msgA('Toujours dispo ?')] } }));
  await serie(m); await tick(m, 4);
  // Le pire cas : Vinted relu SANS sa réponse (capture d'avant, page en retard) — le journal seul sait qu'elle est partie.
  for (const k of Object.keys(m.ajoutes)) delete m.ajoutes[k];
  m.L['harvest_' + UID + '_conv_89701'].capturedAt = new Date(Date.now()).toISOString();
  try { m.c._filsPrimes.clear(); } catch (_) {}
  await serie(m); await tick(m, 4);
  dit(m.ecrits.length === 1, 'L3 « Répondre aux messages » touché deux fois ⇒ UNE réponse au même message', JSON.stringify(m.ecrits));

  console.log(`\n${ok} ✅  ${ko} ❌`);
  if (process.argv.includes('--prouve') && !ko) await prouver();
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });

// Chaque règle réaffaiblie dans une copie ⇒ ce banc doit rougir.
async function prouver() {
  const src = fs.readFileSync(F_BG, 'utf8');
  const MUT = [
    ['envoi par le formulaire', "      r = await raEnvoyerMessage(uid, acc, du.conv, du.texte, f && f.alias);", "      r = await interfaceVinted(acc, 'message', { conv: du.conv, texte: du.texte });"],
    ['compte de l’onglet ignoré', "  if (opts.uid != null && String(opts.uid) !== String(uid)) return", "  if (false) return"],
    ['langue de l’acheteur ignorée', "  const langue = R0.langueAcheteur && RAC_LANGUES.includes(lgA) ? lgA : langueVendeur;", "  const langue = langueVendeur;"],
    ['merci envoyé', "      if (p.accuse) { s.pas.push", "      if (false) { s.pas.push"],
    ['deux fois', "      else if (['fait', 'envol', 'incertain'].includes(ex.etat))", "      else if (false)"],
    ['série bloquée moteur éteint', "    if (!tout && !oIA && !serie) return 0;", "    if (!tout && !oIA) return 0;"],
    ['série sans négociation', "    if (!opts.nego) return Object.assign(base, { texte: null, raison: 'prix' });", "    if (true) return Object.assign(base, { texte: null, raison: 'prix' });"],
    ['vendue ailleurs ignorée', "    if (etatA !== 'en_vente' || gdA) return Object.assign(base, { texte: null, raison: 'dispo_pas_prouvee' });", "    if (false) return null;"],
    ['plancher pas relu au geste', "!(Number(du.offre.prixC) >= pl)", "false"],
    ['série sans arrêt', "if (s1) for (const e of j) if (e && e.serie === s1.at && e.etat === 'prevu')", "if (false) for (const e of j) if (e)"],
    ['achat compris', "      if (!f || !f.item || f.achat || !f.messages.length) continue;", "      if (!f || !f.item || !f.messages.length) continue;"],
    ['il a parlé en dernier', "      if (!der || der.deMoi !== false || maintenant - tq > RA_SERIE_AGE_MS) continue;", "      if (!der || maintenant - tq > RA_SERIE_AGE_MS) continue;"],
  ];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-rep-env-'));
  let rouges = 0;
  for (const [nom, a, b] of MUT) {
    if (!src.includes(a)) { console.log('⚠️  mutation introuvable : ' + nom); rouges--; continue; }
    const f = path.join(dir, 'bg.js'); fs.writeFileSync(f, src.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8' });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log((rouge ? '🟥 rouge (bien) : ' : '🟩 VERT (mauvais) : ') + nom);
  }
  if (rouges !== MUT.length) { console.log('❌ une mutation n’a pas fait rougir le banc'); process.exitCode = 1; }
}
