#!/usr/bin/env node
// audit-boutique-messages (29 déc. 2026, revue Web Store, règle « Spam ») — DANS LE PAQUET DU CHROME WEB STORE, AUCUN MESSAGE
// NE PART TOUT SEUL. La règle du Store : jamais un message envoyé pour l'utilisateur sans qu'il puisse confirmer le CONTENU
// et les DESTINATAIRES. Le zip installé à la main garde les automatismes décidés par Julien (§3) ; le paquet de la boutique
// (scripts/zip-extension.cjs `boutiquer`) passe la ligne <paquet-boutique> à `true`.
// Exécute le VRAI background.js dans un vm (scripts/_fond-vm.cjs), deux fois :
//  B1. la source (PAQUET_BOUTIQUE faux) : `messageAutoPermis` dit oui — rien n'est retiré au zip servi ;
//  B2. la copie de la boutique : chaque moteur qui écrit SEUL à un tiers s'arrête AVANT toute lecture ou écriture
//      (pilote des favoris, lot aux favoris, agent, réponses aux acheteurs, absence, relance des offres, relances,
//      après-vente Vinted et Leboncoin) — aucune requête Vinted, aucune écriture en base ;
//  B3. « Allumer » l'envoi automatique des favoris est refusé (code `boutique`) avant toute écriture ; l'éteindre reste permis ;
//  B4. le moteur d'offres ne joint aucun texte (ni modèle ni IA) : `textesAuto` coupe le message de l'acceptation, du refus
//      et de la contre-offre, et l'IA n'est pas demandée ;
//  B8. « Stock automatique » n'écrit à personne (1er janv., décision transmise par la session principale) : il marche dans la boutique, pendant que
//      les messages d'après-vente et l'évaluation, TOUS allumés, n'y partent jamais (la source, elle, les envoie) ;
//  B6. un message AUTOMATIQUE aux favoris venu de la file serveur est refusé (« boutique ») avant toute requête ;
//  B5. `boutiquer` ne change QUE la ligne <paquet-boutique> (une ligne, et une seule).
// `--src chemin` : une autre copie de background.js (preuve sur le code d'avant, §6.1). Données inventées (dépôt public).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const iSrc = process.argv.indexOf('--src');
const F_BG = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(R, 'vinted-sync-extension/background.js');
const BG = fs.readFileSync(F_BG, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null ? ' — ' + d : '')); };

(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const { boutiquer } = require('./zip-extension.cjs');
  let BOUT = null;
  try { BOUT = boutiquer(BG); } catch (e) { dit(false, 'B5 la ligne <paquet-boutique> existe (une seule fois) dans background.js', String(e && e.message)); }
  if (BOUT) {
    const a = BG.split('\n'), b = BOUT.split('\n');
    const diff = a.map((l, i) => (l !== b[i] ? i : -1)).filter((i) => i >= 0);
    dit(a.length === b.length && diff.length === 1 && /PAQUET_BOUTIQUE = true; \/\/ <paquet-boutique>/.test(b[diff[0]]), 'B5 le paquet de la boutique ne change QU’UNE ligne de background.js', diff.length + ' lignes changées');
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-boutique-'));
  const fBout = path.join(tmp, 'background.js');
  if (BOUT) fs.writeFileSync(fBout, BOUT);
  const lancer = async (src) => {
    const j = { vinted: 0, ecritures: 0 };
    const f = faireFond({ src, vinted: () => { j.vinted++; return { status: 200, body: {} }; } });
    return { f, j };
  };
  // B1 — la source : rien n'est coupé.
  {
    const { f } = await lancer(F_BG);
    const permis = typeof f.ctx.messageAutoPermis === 'function' ? f.ctx.messageAutoPermis('essai') : null;
    dit(permis === true, 'B1 la source (zip servi) garde les automatismes : messageAutoPermis = oui', String(permis));
    let r = null; try { r = await f.ctx.executerMessageFavori('111', null, { jeton: '11111111-2222-3333-4444-555555555555', auto: true, itemId: '123456', recipientId: '999' }); } catch (e) { r = { erreur: String(e && e.message) }; }
    dit(!(r && r.json && r.json.raison === 'boutique'), 'B1 la source : un favori automatique n’est pas refusé « boutique »', JSON.stringify(r && r.json || r));
  }
  if (!BOUT) { fini(); return; }
  // B2 — la boutique : chaque moteur s'arrête avant de rien lire ni écrire.
  {
    const { f, j } = await lancer(fBout);
    const C = f.ctx;
    dit(typeof C.messageAutoPermis === 'function' && C.messageAutoPermis('essai') === false, 'B2 la boutique : messageAutoPermis = non');
    const sbAvant = JSON.stringify(f.lignes || {});
    const moteurs = [
      ['agentTick', () => C.agentTick('111'), (r) => r === 0],
      ['raTick', () => C.raTick('111'), (r) => r === 0],
      ['absenceTick', () => C.absenceTick('111'), (r) => r === 0],
      ['relanceOffresAuto', () => C.relanceOffresAuto('111'), (r) => r === 0],
      ['lotFavorisAuto', () => C.lotFavorisAuto('111'), (r) => r === 0],
      ['piloteFavorisTick', () => C.piloteFavorisTick(), (r) => r && r.etat === 'boutique'],
      ['apresVenteLbcTick', () => C.apresVenteLbcTick(), (r) => r && r.saute === 'boutique'],
      ['relancesAutoTick', () => C.relancesAutoTick(), (r) => r && r.saute === 'boutique'],
    ];
    for (const [nom, fn, bon] of moteurs) {
      let r; try { r = await fn(); } catch (e) { r = { erreur: String(e && e.message) }; }
      // Le refus est la PREMIÈRE instruction du moteur (avant tout verrou, lecture ou écriture) : un moteur qui rendrait 0
      // pour une autre raison (réglage éteint au banc) ne passe pas pour gardé.
      const m = new RegExp('\\n(?:async )?function ' + nom + '\\([^\\n]*?\\) \\{\\s*if \\(!messageAutoPermis\\(').exec(BOUT);
      dit(bon(r) && !!m, 'B2 ' + nom + ' ne part pas dans le paquet de la boutique (refus en première instruction)', JSON.stringify(r) + (m ? '' : ' · refus pas en tête'));
    }
    // B6 — un message AUTOMATIQUE aux favoris venu de la file serveur (`body.auto`) : refusé avant toute lecture (même un jeton valide).
    {
      const n0 = j.vinted; let r = null;
      try { r = await C.executerMessageFavori('111', null, { jeton: '11111111-2222-3333-4444-555555555555', auto: true, itemId: '123456', recipientId: '999' }); } catch (e) { r = { erreur: String(e && e.message) }; }
      dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'boutique' && j.vinted === n0, 'B6 un favori AUTOMATIQUE de la file ne part pas dans le paquet de la boutique (refusé « boutique », aucune requête)', JSON.stringify(r && r.json || r));
    }
    // B7 — le MÊME envoi sur SON clic (sans `auto`) : jamais refusé « boutique », et exactement la réponse de la source.
    {
      const clic = { jeton: '11111111-2222-3333-4444-555555555555', itemId: '123456', recipientId: '999' };
      const lance = async (X) => { try { const r = await X.executerMessageFavori('111', null, { ...clic }); return JSON.stringify((r && r.json) || r); } catch (e) { return 'erreur ' + (e && e.message); } };
      const b = await lance((await lancer(fBout)).f.ctx), s0 = await lance((await lancer(F_BG)).f.ctx);
      dit(b === s0 && !/"boutique"/.test(b) && !/^erreur/.test(b), 'B7 l’envoi sur SON clic passe cette porte, pareil dans les deux paquets', b + ' / ' + s0);
    }
    dit(j.vinted === 0, 'B2 aucune requête Vinted', j.vinted + ' requêtes');
    dit(JSON.stringify(f.lignes || {}) === sbAvant, 'B2 aucune écriture en base');
  }
  // B8 — l'après-vente entière allumée, une vente d'avant puis une vente finalisée d'une annonce en 3 exemplaires.
  {
    const UID = '111', T0 = Date.now(), iso = (t) => new Date(t).toISOString(), T = ['Merci pour ton achat.'];
    const det = (item, fin) => ({ capturedAt: iso(T0 - 6e4), payload: { transaction: { id: 1, status: fin ? 450 : 200, status_title: fin ? 'Commande finalisée' : 'Le paiement a été validé', item_id: item } } });
    const vente = (tx) => ({ transaction_id: tx, conversation_id: Number('9' + tx), status: 'Commande finalisée', date: iso(T0 - 36e5), title: 'Article ' + tx });
    const jouer = async (src) => {
      const conv = (c) => ({ id: Number(c), transaction: { id: Number(String(c).slice(1)) }, opposite_user: { id: 8102, feedback_reputation: 1, feedback_count: 10 }, messages: [] });
      const lignes = { main: { vinted_annonce_numeros: { 4242: { numero: '12', accountId: UID } }, vinted_bleam: { v: 1, comptes: { [UID]: { msgVente: { actif: true, textes: T }, msgFinalise: { actif: true, textes: T }, msgEvaluation: { actif: true, textes: T, heures: 0 }, eval5: { actif: true, textes: T }, stockAuto: { actif: true, stock: { 12: 3 } } } } } },
        [`harvest_${UID}_orders_sold`]: { capturedAt: iso(T0 - 6e4), nItems: 1, payload: { my_orders: [vente(1101)] } }, [`harvest_${UID}_txn_1101`]: det(4300, true), [`harvest_${UID}_conv_91102`]: { capturedAt: iso(T0), payload: { conversation: conv('91102') } } };
      const f = faireFond({ src, lignes, store: { vrmCloisonne: true, vrmChoixComptes: { [UID]: { choix: 'oui', at: T0 } } }, connecte: UID, vinted: (q) => { const c = /\/conversations\/(9\d+)$/.exec(String((q && q.chemin) || '')); return { status: 200, body: c ? { code: 0, conversation: conv(c[1]) } : { code: 0 } }; } });
      const C = f.ctx, gestes = []; C.attendreEcriture = async () => ({ ok: true }); C.porteDiscretion = async () => null; C.secuGeste = async () => null; C.executerCommande = async (m) => { gestes.push(m); return { accepte: true, etape: 'fait' }; };
      const ecrits = []; if (typeof C.interfaceVinted === 'function') C.interfaceVinted = async (acc, quoi) => { ecrits.push(quoi); return { ok: true }; };
      const passe = async () => { const r = await C.apresVenteTick('banc'); await C.chrome.storage.local.set({ vrmBleamProchain: {} }); return r; };
      const L = f.lignes[`harvest_${UID}_orders_sold`], rs = [await passe()];
      L.payload.my_orders.unshift(vente(1102)); L.capturedAt = iso(T0 - 5e4); f.lignes[`harvest_${UID}_txn_1102`] = det(4242, true);
      for (let i = 0; i < 6; i++) rs.push(await passe());
      return { gestes, ecrits: ecrits.concat(f.j.vinted.filter((x) => String(x.methode || '').toUpperCase() !== 'GET').map((x) => x.chemin)), rs };
    };
    const s = await jouer(F_BG), b = await jouer(fBout);
    dit(s.ecrits.length > 0 && s.gestes.length === 1, 'B8 (le banc mord) la source envoie les messages d’après-vente allumés ET remet l’article en ligne', JSON.stringify(s).slice(0, 600));
    dit(b.gestes.length === 1 && b.gestes[0].cmd === 'recreerVinted' && b.gestes[0].id === '4242', 'B8 « Stock automatique » marche dans le paquet de la boutique (une remise en ligne, la bonne annonce)', JSON.stringify(b).slice(0, 600));
    dit(b.ecrits.length === 0, 'B8 aucun message, aucune évaluation ne part à côté, même tous allumés', JSON.stringify(b.ecrits));
  }
  // B3 — « Allumer » les favoris automatiques : refusé avant l'écriture (le serveur de banc répond, on compte les appels).
  {
    const corps = BOUT.slice(BOUT.indexOf('async function favorisAutoCarte('));
    const fin = corps.indexOf('\nasync function ', 10);
    const fn = corps.slice(0, fin > 0 ? fin : 4000);
    const iGate = fn.indexOf("messageAutoPermis('favoris_auto_allumer')"), iEcrit = fn.indexOf("'auto_regler'");
    dit(iGate > 0 && iEcrit > 0 && iGate < iEcrit && /v\.actif && !messageAutoPermis\('favoris_auto_allumer'\)\) return \{ ok: false, code: 'boutique'/.test(fn), 'B3 « Allumer » l’envoi automatique des favoris est refusé avant toute écriture (l’éteindre reste permis)');
  }
  // B4 — le moteur d'offres : aucun texte joint, pas d'IA.
  {
    const i0 = BOUT.indexOf('async function autoAccepterOffresUnPassage(');
    const corps = BOUT.slice(i0, BOUT.indexOf('\nasync function ', i0 + 10));
    dit(/const ia = messageAutoPermis\('offres_ia'\) \? await iaOffres\(uid\) : null;/.test(corps), 'B4 l’IA des offres n’est pas demandée dans la boutique');
    dit(/const textesAuto = messageAutoPermis\('offres_messages'\);/.test(corps), 'B4 le moteur d’offres sait s’il peut joindre un texte');
    dit(/messages: !textesAuto \? \[\] :/.test(corps), 'B4 la contre-offre automatique part sans texte');
    dit(/if \(!textesAuto\) msgAccepte = null;/.test(corps), 'B4 l’acceptation automatique part sans texte');
    dit(/msg: !textesAuto \? null : quoi === 'reject'/.test(corps), 'B4 le refus automatique part sans texte');
    dit((corps.match(/repondreOffre\(\{/g) || []).length === 1 && (corps.match(/contreOffreAuto\(\{/g) || []).length === 1, 'B4 un seul envoi de chaque sorte dans le moteur (tous gardés)', (corps.match(/repondreOffre\(\{/g) || []).length + ' / ' + (corps.match(/contreOffreAuto\(\{/g) || []).length);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  fini();
})().catch((e) => { console.log('  ❌ banc en erreur — ' + (e && e.stack || e)); process.exit(1); });
function fini() { console.log((ko ? '❌' : '✅') + ` audit-boutique-messages : ${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0); }
