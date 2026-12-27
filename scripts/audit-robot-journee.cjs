#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE ROBOT SUR UNE JOURNÉE — « que le robot envoie bien des messages quand il
//  faut » (Julien, 22 déc.). Le vrai `background.js` (`_fond-vm.cjs`), horloge
//  AVANCÉE (8 h, un passage toutes les 30 s), DEUX comptes Vinted (A dans
//  l'onglet, B connu de VRM mais pas dans l'onglet), données inventées aux
//  formes mesurées (offres `offer_request_message` au prix `{ amount }`, fils
//  `action_message`, ventes `my_orders`).
//
//  Automatismes allumés (ils sont ÉTEINTS par défaut — vérifié à part, §0) :
//    · le moteur d'offres (accepte ≥ prix mini, refuse sous SON seuil avec SON
//      message, message « je viens d'accepter » si la conversation n'est pas
//      engagée) ;
//    · les relances automatiques (livrée depuis 2 j, au point relais depuis 3 j).
//  Chaque écriture vers Vinted est COMPTÉE et comparée à la liste ATTENDUE, À
//  L'UNITÉ PRÈS : ni une de plus (doublon, mauvais compte, vente annulée,
//  litige, finalisée), ni une de moins.
//  En plus : jamais deux écritures en vol, une offre seulement après son délai
//  tiré AU HASARD (jamais deux fois le même), le fil RELU avant d'agir, et le
//  journal du robot ne dit « accepté » qu'après la réponse de Vinted.
//  Usage : node scripts/audit-robot-journee.cjs [--src bg.js] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // une relance de plus : l'écriture au registre n'empêche plus le doublon
  doublon: [[`  if (l.length >= RL_MAX_ENVOIS) return res(false, 'deja-deux', { jours, seuil });\n`, ''], [`  if (!R.deuxieme) return res(false, 'deja', { jours, seuil });\n`, '']],
  // les relances prennent un AUTRE compte que celui de l'onglet (le compte B)
  compte: [[`  const uid = await compteOngletPourAuto();\n  if (!uid) return { saute: 'onglet' };\n  const m = await lireMain([BLEAM_CLE]).catch(() => null);\n  if (!m) return { lu: false };\n  const R = rlReglage(`, `  const uid = (await compteOngletPourAuto()) && '222';\n  if (!uid) return { saute: 'onglet' };\n  const m = await lireMain([BLEAM_CLE]).catch(() => null);\n  if (!m) return { lu: false };\n  const R = rlReglage(`]],
  // le litige n'arrête plus la relance
  litige: [[`  if ([430, 440].includes(Number(txStatus))) return { oui: true, raison: 'transaction' };\n`, '']],
};
function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n < 1) { console.log(`❌ mutation ${nom} : ancre absente`); process.exit(1); }
    s = s.split(de).join(vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-robotj-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} });
  return { src: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    if (code !== 0) rouges++;
    console.log(`${code !== 0 ? '✅' : '❌'} mutation « ${nom} » ${code !== 0 ? 'passe au rouge' : 'reste VERTE (le contrôle ne la voit pas)'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}${det ? ' — ' + det : ''}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

// ── Valeurs FACTICES ──
const A = '111', B = '222', OPP = 555;
const T0 = Date.now(), MIN = 60000, H = 3600000, J = 864e5;
const iso = (t) => new Date(t).toISOString();
const etatMsg = (titre, sous, at) => ({ entity_type: 'action_message', created_at_ts: iso(at), entity: { title: titre, subtitle: sous } });
const LIVREE = (at) => etatMsg('Commande livrée !', "L'acheteur a reçu sa commande. Ton paiement te sera transféré d'ici le 30 nov. 10:00, sauf s'il signale un problème entre-temps.", at);
const AU_POINT = (at) => etatMsg('Ton colis est arrivé !', 'Le colis est arrivé au point relais (informations de suivi)', at);
const ST_LIVREE = 'Commande livrée ! ', ST_POINT = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const FINAL = "Commande finalisée - l'acheteur a validé la commande", ANNULEE = 'Commande annulée - article indisponible ';
const vente = (tx, o = {}) => Object.assign({ transaction_id: Number(tx), conversation_id: Number('9' + tx), status: ST_LIVREE, transaction_user_status: 'waiting', date: iso(T0 - 10 * J), title: 'Paire ' + tx, price: { amount: '50.0', currency_code: 'EUR' } }, o);
const fil = (tx, msgs, o = {}) => ({ capturedAt: iso(T0 - H), payload: { conversation: Object.assign({ id: Number('9' + tx), opposite_user: { id: OPP, login: 'acheteur_' + tx }, transaction: { id: Number(tx), status: 230, is_completed: false }, messages: msgs }, o) } });
// Une conversation qui porte UNE offre en attente.
const convOffre = ({ item, tx, oid, prix, user = 500 }) => ({ capturedAt: iso(T0), payload: { conversation: {
  id: '8' + oid, description: 'Paire', opposite_user: { id: user, login: 'acheteur', feedback_reputation: 0.96, review_count: 40 },
  transaction: { item_id: String(item) },
  messages: [{ entity_type: 'offer_request_message', entity: { user_id: user, current: true, status: 10, status_title: '', price: { amount: String(prix), currency_code: 'EUR' }, transaction_id: Number(tx), offer_request_id: Number(oid) } }] } } });

// Ce qui est chez Vinted : compte A (l'onglet) et compte B (pas dans l'onglet).
const OFFRES_A = [
  { item: 444, tx: 9001, oid: 7001, prix: 45, min: 40 },             // ≥ mini ⇒ acceptée + message (conversation pas engagée)
  { item: 445, tx: 9002, oid: 7002, prix: 20, min: 40, refuse: 30 }, // < seuil ⇒ refusée + SON message
  { item: 446, tx: 9003, oid: 7003, prix: 35, min: 40, refuse: 30 }, // entre les deux ⇒ rien (à lui de négocier)
];
const OFFRES_B = [{ item: 744, tx: 9901, oid: 7901, prix: 99, min: 40 }];   // au compte B : jamais depuis l'onglet de A
const VENTES_A = [
  vente(101, { status: ST_LIVREE }),                                    // livrée depuis 3 j ⇒ UNE relance
  vente(102, { status: ST_POINT }),                                     // au point depuis 4 j ⇒ UNE relance
  vente(103, { status: ST_LIVREE }),                                    // livrée depuis 1 j ⇒ rien (trop tôt)
  vente(104, { status: ST_LIVREE }),                                    // litige (transaction 440) ⇒ jamais
  vente(105, { status: FINAL, transaction_user_status: 'completed' }),  // finalisée ⇒ jamais
  vente(106, { status: ANNULEE, transaction_user_status: 'failed' }),   // annulée ⇒ jamais
];
const FILS_A = { 101: fil(101, [LIVREE(T0 - 3 * J)]), 102: fil(102, [AU_POINT(T0 - 4 * J)]), 103: fil(103, [LIVREE(T0 - 1 * J)]),
  104: fil(104, [LIVREE(T0 - 5 * J)], { transaction: { id: 104, status: 440, is_completed: false } }), 105: fil(105, [LIVREE(T0 - 6 * J)]), 106: fil(106, [LIVREE(T0 - 6 * J)]) };
const VENTES_B = [vente(901, { status: ST_LIVREE })];
const FILS_B = { 901: fil(901, [LIVREE(T0 - 3 * J)]) };
const MSG_REFUS = 'Merci, c’est un peu bas pour moi.';

// La liste ATTENDUE, à l'unité près (méthode + chemin).
const ATTENDU = [
  'PUT /api/v2/transactions/9001/offer_requests/7001/accept',
  'POST /api/v2/conversations/87001/replies',      // « je viens d'accepter votre offre »
  'PUT /api/v2/transactions/9002/offer_requests/7002/reject',
  'POST /api/v2/conversations/87002/replies',      // SON message de refus
  'POST /api/v2/conversations/9101/replies',       // relance « livrée »
  'POST /api/v2/conversations/9102/replies',       // relance « au point relais »
].sort();

function monde({ auto = true, relances = true } = {}) {
  const nums = {};
  for (const o of OFFRES_A.concat(OFFRES_B)) nums[String(o.item)] = { num: String(o.item), min: o.min, refuse: o.refuse };
  const lignes = {
    main: { capturedAt: iso(T0), vinted_annonce_numeros: nums, vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } },
      vinted_offres_garde: { v: 1, at: T0, items: [], complet: true, manques: [], ambigus: 0 },
      ...(auto ? { vinted_offres_auto: true, vinted_offre_refus_msg: MSG_REFUS } : {}),
      ...(relances ? { vinted_bleam: { v: 1, comptes: { [A]: { relances: { actif: true } }, [B]: { relances: { actif: true } } } } } : {}) },
    [`harvest_${A}_orders_sold`]: { capturedAt: iso(T0 - MIN), nItems: VENTES_A.length, payload: { my_orders: VENTES_A } },
    [`harvest_${B}_orders_sold`]: { capturedAt: iso(T0 - MIN), nItems: VENTES_B.length, payload: { my_orders: VENTES_B } },
    [`harvest_${A}_listings`]: { capturedAt: iso(T0), payload: { items: OFFRES_A.map((o) => ({ id: o.item, title: 'Paire', price: { amount: String(Math.round(o.prix * 120) / 100) } })) } },
    [`harvest_${B}_listings`]: { capturedAt: iso(T0), payload: { items: OFFRES_B.map((o) => ({ id: o.item, title: 'Paire', price: { amount: String(Math.round(o.prix * 120) / 100) } })) } },
  };
  // (26 déc., 5.806) le profil dit SON id de membre (différent de l'id de session, comme en vrai).
  lignes[`harvest_${A}_profile`] = { capturedAt: iso(T0), payload: { user: { id: 700001, login: 'compte_a' } } };
  for (const o of OFFRES_A) lignes[`harvest_${A}_conv_${o.oid}`] = convOffre(o);
  for (const o of OFFRES_B) lignes[`harvest_${B}_conv_${o.oid}`] = convOffre(o);
  for (const [tx, d] of Object.entries(FILS_A)) lignes[`harvest_${A}_conv_9${tx}`] = d;
  for (const [tx, d] of Object.entries(FILS_B)) lignes[`harvest_${B}_conv_9${tx}`] = d;
  const store = { vrmCloisonne: true };
  const f = faireFond({ src: SRC, lignes, store, connecte: A,
    comptes: [{ vinted_user_id: A, login: 'compte_a', domain: 'www.vinted.fr', access_token: 'jeton' }, { vinted_user_id: B, login: 'compte_b', domain: 'www.vinted.fr', access_token: 'jeton' }],
    // Le faux Vinted : il rend le FIL tel qu'il est (relu avant le geste) et accepte toute écriture.
    vinted: (e) => {
      const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(e.chemin);
      if (m && e.methode === 'GET') { const l = lignes[`harvest_${A}_conv_${m[1].replace(/^8/, '')}`] || lignes[`harvest_${A}_conv_${m[1]}`]; return l ? { status: 200, body: { conversation: l.payload.conversation } } : { status: 404, body: {} }; }
      return { status: 200, body: { code: 0 } };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  f.ctx.attendreEcriture = async () => ({ ok: true });
  f.ctx.porteDiscretion = async () => null;
  f.ctx.secuGeste = async () => null;
  return f;
}
const ecritures = (f) => f.j.vinted.filter((x) => x.methode !== 'GET');
const cle = (x) => `${x.methode} ${x.chemin}`;

(async () => {
  console.log('\n── 0. Éteints par défaut : une journée entière, AUCUN message');
  await essaie('eteints', async () => {
    const f = monde({ auto: false, relances: false });
    for (let t = 0; t <= 2 * H; t += 30000) { f.ctx.__decalage = t; await f.ctx.autoAccepterOffres(A); await f.ctx.relancesAutoTick(); }
    dit(ecritures(f).length === 0, '0. moteur d’offres et relances éteints ⇒ 0 écriture en 2 h', JSON.stringify(ecritures(f).map(cle)));
  });

  console.log('\n── 1. Une journée de 8 h, deux comptes, tout allumé');
  const f = await essaie('journee', async () => {
    const f = monde({});
    const ecrParHeure = {};
    for (let t = 0; t <= 8 * H; t += 30000) {
      f.ctx.__decalage = t;
      const avant = ecritures(f).length;
      await f.ctx.autoAccepterOffres(A);
      await f.ctx.autoAccepterOffres(B);          // le compte B n'est PAS dans l'onglet : rien ne doit partir
      await f.ctx.relancesAutoTick();
      const n = ecritures(f).length - avant;
      for (const x of ecritures(f).slice(avant)) (f.__quand = f.__quand || {})[cle(x)] = t;
      if (n) ecrParHeure[Math.floor(t / H)] = (ecrParHeure[Math.floor(t / H)] || 0) + n;
    }
    f.__parHeure = ecrParHeure;
    return f;
  });
  if (f) {
    const vu = ecritures(f).map(cle).sort();
    const enTrop = vu.filter((x, i) => vu.indexOf(x) !== i || !ATTENDU.includes(x));
    const manque = ATTENDU.filter((x) => !vu.includes(x));
    console.log(`     écritures vers Vinted : ${vu.length} (attendu ${ATTENDU.length})`);
    for (const x of vu) console.log(`       · ${x}`);
    dit(vu.length === ATTENDU.length && !enTrop.length && !manque.length, '1. chaque message attendu est parti, une seule fois, et rien d’autre (à l’unité près)', `en trop ${JSON.stringify(enTrop)} · manque ${JSON.stringify(manque)}`);
    dit(!vu.some((x) => /7901|9901/.test(x)), '2. jamais au nom du compte B (pas dans l’onglet)');
    dit(!vu.some((x) => /91(03|04|05|06)\//.test(x)), '3. jamais pour une vente trop récente, en litige, finalisée ou annulée');
    dit(!vu.some((x) => /7003/.test(x)), '4. l’offre entre le seuil et le prix mini : à lui de négocier, rien ne part');
    dit(f.j.maxEnVol <= 1, '5. jamais deux requêtes Vinted en vol', String(f.j.maxEnVol));
    const refus = ecritures(f).find((x) => /87002\/replies$/.test(x.chemin));
    let corps = ''; try { corps = JSON.parse(refus.corps).reply.body; } catch (_) {}
    dit(corps === MSG_REFUS, '6. le refus porte SON message, mot pour mot', corps);
    // L'acceptation ne part qu'après un délai tiré au hasard, et le fil est RELU juste avant.
    const acc = ecritures(f).find((x) => /7001\/accept$/.test(x.chemin));
    const relu = acc && f.j.vinted.some((x) => x.methode === 'GET' && /\/conversations\/87001$/.test(x.chemin) && x.at <= acc.at);
    dit(!!relu, '7. le fil de l’offre est RELU chez Vinted avant l’acceptation');
    const tA = (f.__quand || {})['PUT /api/v2/transactions/9001/offer_requests/7001/accept'], tR = (f.__quand || {})['PUT /api/v2/transactions/9002/offer_requests/7002/reject'];
    dit(tA >= 3 * MIN && tA <= 21 * MIN && tR >= 3 * MIN && tR <= 21 * MIN && tA !== tR, '8. l’offre (vue dès 8 h) ne part qu’après SON délai tiré au hasard (3 à 20 min), jamais deux fois le même', `acceptée à +${Math.round(tA / MIN)} min, refusée à +${Math.round(tR / MIN)} min`);
    const pire = Math.max(0, ...Object.values(f.__parHeure));
    dit(pire <= 15, '9. au plus 15 écritures dans une heure (plafonds tenus)', `pire heure : ${pire}`);
    const j = await f.ctx.lireJournalRobot().catch(() => null);
    const lignesAuto = Array.isArray(j) ? j.filter((e) => e && e.k === 'auto') : [];
    dit(lignesAuto.length >= 2, '10. le journal du robot dit chaque acceptation / refus (écrit après la réponse de Vinted)', `${lignesAuto.length} ligne(s)`);
    // Six jours de plus (un passage toutes les 10 min) : aucune relance ni offre ne repart pour les mêmes ventes (jamais deux fois sans
    // SON accord pour une 2ᵉ relance). La vente livrée il y a 1 j, elle, devient relançable : UNE relance, normale.
    const n0 = ecritures(f).map(cle);
    for (let t = 8 * H; t <= 6 * J; t += 10 * MIN) { f.ctx.__decalage = t; await f.ctx.autoAccepterOffres(A); await f.ctx.relancesAutoTick(); }
    const n1 = ecritures(f).map(cle);
    const nouv = n1.slice(n0.length);
    dit(nouv.filter((x) => /9101\/|9102\/|7001|7002|7003/.test(x)).length === 0, '11. six jours de plus : jamais deux fois pour la même vente ou la même offre', JSON.stringify(nouv));
    dit(nouv.length === 1 && /9103\/replies$/.test(nouv[0] || ''), '12. la vente livrée hier devient relançable à J+2 : UNE relance, rien d’autre', JSON.stringify(nouv));
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-robot-journee : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
