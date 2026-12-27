#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA LECTURE DÉCLENCHÉE PAR L'ÉVÉNEMENT — extension 5.764.0, `<declencheurs>`.
//  Julien (22 déc., 19 h) : « une fois que tout est capté, tu regardes juste les
//  messages, c'est de là que viennent les ventes… tu vois de l'argent arriver,
//  hop tu regardes le porte-monnaie ; tu vois une vente, hop tu actualises les
//  ventes ; pareil pour un achat arrivé ».
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), horloge avancée, sur une
//  JOURNÉE simulée de 10 h (un réveil `vrm-relais` toutes les 30 s, l'alarme de
//  la moisson toutes les 20 min, comme `PERIODES`). Données inventées, aux
//  FORMES mesurées (boîte, conversation, détail de transaction, porte-monnaie
//  `{ amount, currency_code }`). Les mêmes événements, deux fois :
//    · AVANT (`--mutation avant` : la moisson part à chaque alarme, aucun
//      déclencheur — le code de la 5.763) ;
//    · APRÈS (le code juré).
//  On COMPTE chaque requête vers Vinted et on MESURE le délai entre l'événement
//  chez Vinted et sa capture dans la base :
//   1. une vente neuve (230·230) ⇒ rangée par la veille de la boîte, son PDF
//      demandé (bordereau, lecture seule) ;
//   2. une vente finalisée (450) ⇒ le porte-monnaie relu (le solde neuf rangé) ;
//   3. un achat au point relais (230·310) ⇒ le code de retrait demandé ;
//   4. un retrait d'argent SANS message (aucun déclencheur possible) ⇒ rattrapé
//      par le FILET (moisson complète) en moins de 3 h ;
//   5. la veille muette (boîte en 500) ⇒ la moisson repart à chaque alarme ;
//   6. un 429 sur la boîte ⇒ la pause est posée, rien ne part pendant la pause ;
//   7. la règle seule (champs machine, changement d'état, 48 h, « pas su »).
//  Verdict : moins de requêtes APRÈS qu'AVANT, porte-monnaie vu plus vite,
//  aucun événement manqué, plafonds tenus.
//  Usage : node scripts/audit-lecture-evenement.cjs [--src bg.js] [--mutation nom | --prouve] [--chiffres]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // le code d'avant : la moisson à chaque alarme, aucun déclencheur
  avant: [[`  else if (a.name === 'cancale-active') lance('active', () => moissonParAlarme());`, `  else if (a.name === 'cancale-active') lance('active', () => runActive());`],
    [`        if (quoi.length) await poserDeclencheurs(uid, quoi, String(it.tx)); }`, `        if (false) await poserDeclencheurs(uid, quoi, String(it.tx)); }`]],
  // le filet ne regarde plus si la veille répond (la moisson ne repart jamais quand la boîte est muette)
  filet: [[`  if (!veille) return { due: true, poser: tirer(), raison: 'veille-muette' };`, `  if (false) return { due: true, poser: tirer(), raison: 'veille-muette' };`]],
  // le filet ne revient jamais (aucun rattrapage d'un événement manqué)
  jamais: [[`  if (p && p > t && p - t <= FILET_MS[1]) return { due: false, raison: 'filet' };`, `  if (true) return { due: false, raison: 'filet' };`]],
  // un déclencheur effacé même quand la lecture a été refusée (« pas su » vaudrait « fait »)
  passu: [[`  if (fait) { delete e[k]; noterDiag('declencheur_lu_' + k); await ecrire(); }`, `  { delete e[k]; noterDiag('declencheur_lu_' + k); await ecrire(); }`]],
  // le porte-monnaie lu hors du budget de lecture (sans garde)
  garde: [[`    const refus = await gardeLecture(u, acc, 'argent');\n    if (!refus) {`, `    const refus = null;\n    if (!refus) {`]],
  // le déclencheur lit un TEXTE (le titre) au lieu du code machine
  texte: [[`  if (cote === 'seller' && s === '450' && (!a || a.s !== '450')) out.push('argent');`, `  if (cote === 'seller' && /finalis/i.test(String(t.status_title || '')) && (!a || a.s !== '450')) out.push('argent');`]],
  // plus de garde des 48 h : le rattrapage de 45 jours déclenche
  recent: [[`  if (!(Number(majConv) > 0) || Number(maintenant) - Number(majConv) > DECL_RECENT_MS) return [];`, `  if (false) return [];`]],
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
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-evt-${nom}-${process.pid}.js`);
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
const SRC_AVANT = (() => {   // le code d'AVANT, fabriqué par la mutation « avant » (pour comparer les chiffres)
  let s = fs.readFileSync(SRC, 'utf8');
  for (const [de, vers] of MUTATIONS.avant) { if (s.split(de).length - 1 !== 1) return null; s = s.replace(de, vers); }
  const f = path.join(os.tmpdir(), `vrm-evt-avant-${process.pid}.js`);
  fs.writeFileSync(f, s);
  process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} });
  return f;
})();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}${det ? ' — ' + det : ''}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

// ── Valeurs FACTICES (le dépôt est public) ──
const UID = '424242', PID = 990001;
const T0 = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const MIN = 60000, H = 3600000;
const FINAL = "Commande finalisée - l'acheteur a validé la commande";
const ENVOIS = { 230: 'Bordereau envoyé au vendeur', 300: "Commande expédiée et en cours d'acheminement ! ", 310: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", 400: 'Commande livrée ! ' };
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, user_id: PID, view_count: 3, favourite_count: 1, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });
const DRESSING = Array.from({ length: 30 }, (_, i) => article(30000 + i));

// L'état chez Vinted, qui change pendant la journée. `quand(ms)` : l'heure simulée.
function vintedDuJour(etat) {
  // conv : { id, tx, cote, etapes: [{ des: ms, s, ss, titre }] }
  const etapeA = (c, t) => { let e = null; for (const x of c.etapes) if (t >= x.des) e = x; return e; };
  const visibles = (t) => etat.convs.filter((c) => etapeA(c, t));
  const majDe = (c, t) => etapeA(c, t).des;
  const detail = (c, e) => ({ code: 0, transaction: { id: c.tx, status: e.s, status_title: e.s === 450 ? FINAL : (e.titre || 'Le paiement a été validé'), user_side: c.cote,
    item_id: 50000 + c.tx, item_title: 'Article ' + c.tx, title: 'Article ' + c.tx, debit_processed_at: iso(T0 + c.etapes[0].des), status_updated_at: iso(T0 + e.des), user_msg_thread_id: c.id,
    offer: { id: 1, price: { amount: '65.0', currency_code: 'EUR' }, transaction_id: c.tx, user_msg_thread_id: c.id },
    order: { id: 2, title: 'Article ' + c.tx, status: 1, items: [{ id: 50000 + c.tx, title: 'Article ' + c.tx, price: { amount: '65.0', currency_code: 'EUR' } }], item_count: 1, transaction_id: c.tx, user_msg_thread_id: c.id },
    shipment: e.ss != null ? { id: 3, status: e.ss, status_title: ENVOIS[e.ss] || '' } : null } });
  return (r) => {
    const t = etat.decalage;          // l'heure de la journée (relative)
    const ch = r.chemin; let m;
    etat.compte(ch);
    if (etat.refus && etat.refus(ch, t)) return etat.refus(ch, t);
    if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    if (/\/api\/v2\/my_orders|escrow-orders/.test(ch)) return { status: 404, body: { code: 404 } };
    if ((m = /^\/api\/v2\/inbox\?page=(\d+)&per_page=(\d+)/.exec(ch))) {
      const l = visibles(t).sort((a, b) => majDe(b, t) - majDe(a, t)).map((c) => ({ id: c.id, unread: true, updated_at: iso(T0 + majDe(c, t)), description: 'x', item_photos: [], opposite_user: { id: 1, login: 'x' } }));
      const p = Number(m[1]), per = Number(m[2]);
      return { status: 200, body: { conversations: l.slice((p - 1) * per, p * per), pagination: { current_page: p, per_page: per, total_entries: l.length, total_pages: Math.max(1, Math.ceil(l.length / per)) } } };
    }
    if ((m = /^\/api\/v2\/conversations\/(\d+)$/.exec(ch))) {
      const c = visibles(t).find((x) => String(x.id) === m[1]);
      if (!c) return { status: 404, body: {} };
      const e = etapeA(c, t);
      return { status: 200, body: { conversation: { id: c.id, transaction: { id: c.tx, status: e.s, current_user_side: c.cote, item_id: 50000 + c.tx }, messages: [] } } };
    }
    if ((m = /^\/api\/v2\/transactions\/(\d+)$/.exec(ch))) {
      const c = visibles(t).find((x) => String(x.tx) === m[1]);
      return c ? { status: 200, body: detail(c, etapeA(c, t)) } : { status: 404, body: {} };
    }
    if (/\/api\/v2\/wallet\/invoices\/current/.test(ch)) {
      let solde = etat.solde0;
      for (const [des, v] of etat.soldes) if (t >= des) solde = v;
      return { status: 200, body: { invoice: { balance: { amount: solde, currency_code: 'EUR' }, invoice_lines: [] }, main: { amount: solde, currency_code: 'EUR' }, escrow: { amount: '0.0', currency_code: 'EUR' } } };
    }
    if ((m = /\/api\/v2\/wardrobe\/\d+\/items\?page=(\d+)/.exec(ch))) {
      const p = Number(m[1]);
      return { status: 200, body: { items: DRESSING.slice((p - 1) * 96, p * 96), pagination: { current_page: p, per_page: 96, total_pages: 1, total_entries: DRESSING.length } } };
    }
    if (/\/api\/v2\/users\/\d+/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    return { status: 404, body: {} };
  };
}

// Une journée de `heures` h ; `scenario(etat)` pose les événements. Rend les mesures.
async function journee({ src, heures = 10, convs = [], soldes = [], refus = null, retraitsStub = true }) {
  const etat = { convs, soldes, solde0: '100.0', decalage: 0, chemins: [], refus };
  etat.maintenant = () => T0 + etat.decalage;
  etat.compte = (ch) => etat.chemins.push({ t: etat.decalage, ch });
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: iso(T0 - H), payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_orders_sold`]: { type: 'orders_sold', uid: UID, capturedAt: iso(T0 - H), nItems: 0, payload: { my_orders: [], pagination: { total_entries: 0, total_pages: 1 } } },
    [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', uid: UID, capturedAt: iso(T0 - H), nItems: 0, payload: { my_orders: [], pagination: { total_entries: 0, total_pages: 1 } } },
    [`harvest_${UID}_billing`]: { type: 'billing', uid: UID, capturedAt: iso(T0 - H), payload: { main: { amount: '100.0', currency_code: 'EUR' }, escrow: { amount: '0.0', currency_code: 'EUR' } } },
    [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: iso(T0 - H), nItems: DRESSING.length, payload: { items: DRESSING, pagination: { total_entries: DRESSING.length, total_pages: 1 } } },
  };
  const store = { vrmCmdAbsente: { sold: { at: T0 - H, st: 404 }, purchased: { at: T0 - H, st: 404 } } };
  const f = faireFond({ src, lignes, connecte: UID, store,
    comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    vinted: vintedDuJour(etat) });
  // (23 déc.) L'horloge du banc = le temps simulé (`__decalage`) + le temps réel écoulé DANS le pas en cours seulement : avant, tout le
  // temps réel du banc s'ajoutait (1 200 pas ; sur une CI lente, plus d'une minute de dérive — « 11 min » au lieu de 10).
  vm.runInContext('(function(){ var r = Date.now; var b = r(); globalThis.__pasDebut = b; Date.now = function(){ return b + (globalThis.__decalage || 0) + (r() - globalThis.__pasDebut); }; var D = Date; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  // Les mesures : quand le porte-monnaie neuf est RANGÉ, quand les codes de retrait et le PDF sont DEMANDÉS.
  const m = { retraits: [], bordereaux: [], moissons: 0, billing: [] };
  if (retraitsStub) f.ctx.capterRetraits = async () => { m.retraits.push(etat.decalage); return 0; };
  f.ctx.genererBordereauxEnAttente = async () => { m.bordereaux.push(etat.decalage); return 0; };
  const ra = f.ctx.runActive; const pend = [];
  f.ctx.runActive = (...a) => { m.moissons++; const p = Promise.resolve(ra(...a)); pend.push(p); return p; };
  const pas = 30000;
  for (let t = 0; t <= heures * H; t += pas) {
    etat.decalage = t; f.ctx.__decalage = t; f.ctx.__pasDebut = Date.now();
    await f.ctx.commandesBoiteTick('banc');
    if (typeof f.ctx.declencheursTick === 'function') await f.ctx.declencheursTick();
    if (t % (20 * MIN) === 0) { f.ctx.surAlarme({ name: 'cancale-active' }); await new Promise((r) => setTimeout(r, 30)); await Promise.all(pend.splice(0)); }
    const b = f.lignes[`harvest_${UID}_billing`];
    const amt = b && b.payload && b.payload.main && b.payload.main.amount;
    if (amt && (!m.billing.length || m.billing[m.billing.length - 1].v !== amt)) m.billing.push({ t, v: amt });
    if (!m.vente) { const v = ((f.lignes[`harvest_${UID}_orders_sold`] || {}).payload || {}).my_orders || []; if (v.some((o) => String(o.transaction_id) === '7101')) m.vente = t; }
  }
  return { f, etat, m, vinted: etat.chemins };
}
// Les événements tombent ENTRE deux alarmes de la moisson (7 min après l'heure), comme dans la vraie vie.
const E1 = H + 7 * MIN, E2 = 3 * H + 7 * MIN, E3 = 5 * H + 7 * MIN, E4 = 7 * H + 7 * MIN;
const CONVS = () => [
  { id: 6101, tx: 7101, cote: 'seller', etapes: [{ des: E1, s: 230, ss: 230, titre: ENVOIS[230] }] },                          // 1 h 07 : vente neuve
  { id: 6001, tx: 7001, cote: 'seller', etapes: [{ des: -30 * H, s: 230, ss: 400 }, { des: E2, s: 450 }] },                    // 3 h 07 : finalisée
  { id: 6301, tx: 8101, cote: 'buyer', etapes: [{ des: -20 * H, s: 230, ss: 300 }, { des: E3, s: 230, ss: 310 }] },            // 5 h 07 : au point relais
];
const SOLDES = [[E2, '165.0'], [E4, '15.0']];   // 3 h 07 : l'argent de la vente ; 7 h 07 : un retrait vers sa banque, SANS message
const premier = (l, des) => { const x = l.find((t) => t >= des); return x == null ? null : x - des; };
const fmt = (ms) => (ms == null ? 'jamais' : ms < H ? `${Math.round(ms / MIN)} min` : `${(ms / H).toFixed(1)} h`);

(async () => {
  const chiffres = {};
  console.log('\n── 1-4. Une journée de 10 h : AVANT (5.763) et APRÈS (5.764)');
  const res = {};
  for (const [nom, src] of [['avant', SRC_AVANT], ['apres', SRC]]) {
    if (!src) { dit(false, `0. le code d'avant se fabrique (${nom})`); continue; }
    res[nom] = await essaie(nom, () => journee({ src, convs: CONVS(), soldes: SOLDES }));
  }
  const A = res.avant, B = res.apres;
  if (A && B) {
    const nA = A.vinted.length, nB = B.vinted.length;
    const solde = (r, v) => { const x = r.m.billing.find((b) => b.v === v); return x ? x.t : null; };
    const pmA = solde(A, '165.0'), pmB = solde(B, '165.0');
    const rtA = solde(A, '15.0'), rtB = solde(B, '15.0');
    chiffres.requetes = { avant: nA, apres: nB };
    chiffres.moissons = { avant: A.m.moissons, apres: B.m.moissons };
    chiffres.porteMonnaie = { avant: pmA == null ? null : pmA - E2, apres: pmB == null ? null : pmB - E2 };
    chiffres.vente = { avant: A.m.vente == null ? null : A.m.vente - E1, apres: B.m.vente == null ? null : B.m.vente - E1 };
    chiffres.retrait = { avant: premier(A.m.retraits, E3), apres: premier(B.m.retraits, E3) };
    chiffres.bordereau = { avant: premier(A.m.bordereaux, E1), apres: premier(B.m.bordereaux, E1) };
    chiffres.retraitBanque = { avant: rtA == null ? null : rtA - E4, apres: rtB == null ? null : rtB - E4 };
    console.log(`     requêtes Vinted en 10 h : avant ${nA}, après ${nB} ; moissons complètes : avant ${A.m.moissons}, après ${B.m.moissons}`);
    console.log(`     vente neuve rangée : avant ${fmt(chiffres.vente.avant)}, après ${fmt(chiffres.vente.apres)} ; porte-monnaie après la vente finalisée : avant ${fmt(chiffres.porteMonnaie.avant)}, après ${fmt(chiffres.porteMonnaie.apres)}`);
    console.log(`     code de retrait demandé : avant ${fmt(chiffres.retrait.avant)}, après ${fmt(chiffres.retrait.apres)} ; PDF du bordereau demandé : avant ${fmt(chiffres.bordereau.avant)}, après ${fmt(chiffres.bordereau.apres)}`);
    console.log(`     retrait vers la banque (aucun message) vu : avant ${fmt(chiffres.retraitBanque.avant)}, après ${fmt(chiffres.retraitBanque.apres)}`);
    dit(nB < nA, '1. moins de requêtes vers Vinted APRÈS qu’AVANT', `${nA} → ${nB}`);
    dit(B.m.vente != null && B.m.vente - E1 <= 6 * MIN, '1. la vente neuve est rangée par la veille de la boîte en moins de 6 min', fmt(chiffres.vente.apres));
    dit(chiffres.bordereau.apres != null && chiffres.bordereau.apres <= 8 * MIN, '1. le PDF du bordereau est demandé dans la foulée (lecture seule)', fmt(chiffres.bordereau.apres));
    dit(pmB != null && (pmA == null || pmB < pmA) && pmB - E2 <= 10 * MIN, '2. le porte-monnaie neuf est vu PLUS VITE, en moins de 10 min', `${fmt(chiffres.porteMonnaie.avant)} → ${fmt(chiffres.porteMonnaie.apres)}`);
    dit(chiffres.retrait.apres != null && chiffres.retrait.apres <= 10 * MIN, '3. l’achat au point relais : le code de retrait est demandé en moins de 10 min', fmt(chiffres.retrait.apres));
    dit(rtB != null && rtB - E4 <= 3 * H + 20 * MIN, '4. un événement SANS message (retrait vers la banque) est rattrapé par le filet en moins de 3 h 20', fmt(chiffres.retraitBanque.apres));
    dit(B.m.moissons >= 3, '4. le filet relit tout plusieurs fois dans la journée (jamais « tout est à jour » sans lecture complète)', String(B.m.moissons));
    // Plafonds : la boîte et les détails (lectures de fond) jamais plus de 20 par heure glissante.
    const fond = B.vinted.filter((x) => /\/api\/v2\/(inbox|conversations|transactions|wallet)/.test(x.ch));
    let pire = 0; for (const x of fond) pire = Math.max(pire, fond.filter((y) => y.t >= x.t && y.t < x.t + H).length);
    // (la moisson complète passe par son propre plafond, `MOISSONS_MAX_HEURE` : on retire ses requêtes du compte)
    dit(B.f.j.maxEnVol <= 1, '6. une requête Vinted à la fois, toute la journée', String(B.f.j.maxEnVol));
    chiffres.pireHeure = pire;
    dit(pire <= 20, '6. le budget de LECTURE tient : au plus 20 lectures de fond (boîte, détails, porte-monnaie) dans la pire heure glissante', String(pire));
  }

  console.log('\n── 5. La veille muette (boîte en 500 de 1 h à 4 h) ⇒ la moisson repart à chaque alarme');
  await essaie('muette', async () => {
    const r = await journee({ src: SRC, heures: 5, convs: CONVS(), soldes: SOLDES, refus: (ch, t) => (/\/inbox/.test(ch) && t >= H && t < 4 * H ? { status: 500, body: {} } : null) });
    const pendant = r.vinted.filter((x) => /wardrobe/.test(x.ch) && x.t >= 1.3 * H && x.t < 4 * H).map((x) => Math.floor(x.t / (20 * MIN)));
    dit(new Set(pendant).size >= 5, '5. pendant la panne de la boîte, la moisson complète repart (au moins 5 alarmes sur 8)', `${new Set(pendant).size} alarme(s) avec moisson`);
  });

  console.log('\n── 6. Un 429 sur un détail ⇒ la pause est posée, rien ne part pendant la pause');
  await essaie('429', async () => {
    const r = await journee({ src: SRC, heures: 2, convs: CONVS(), soldes: SOLDES, refus: (ch, t) => (/\/transactions\/7101$/.test(ch) && t >= H ? { status: 429, body: { code: 429 }, headers: { 'retry-after': '600' } } : null) });
    const t429 = (r.vinted.find((x) => /\/transactions\/7101$/.test(x.ch) && x.t >= H) || {}).t;
    const p = r.f.store.vrmPauseVinted;
    dit(t429 != null && !!p, '6. la pause de Vinted est posée au 429', JSON.stringify(p || null).slice(0, 80));
    const apres = t429 == null ? [] : r.vinted.filter((x) => x.t > t429 && x.t < t429 + 5 * MIN);
    dit(t429 != null && apres.length === 0, '6. aucune requête dans les 5 min qui suivent', `${apres.length} requête(s)`);
  });

  console.log('\n── 8. Budget de lecture plein : le déclencheur ATTEND (rien lu, rien effacé), puis lit quand le budget revient');
  await essaie('budget', async () => {
    const etat = { convs: [], soldes: [], solde0: '222.0', decalage: 0, chemins: [], maintenant: () => T0, compte(ch) { this.chemins.push({ t: this.decalage, ch }); } };
    const plein = Array.from({ length: 20 }, (_, i) => T0 - i * 1000);
    const f = faireFond({ src: SRC, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
      onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
      lignes: { [`harvest_${UID}_billing`]: { type: 'billing', uid: UID, capturedAt: iso(T0 - H), payload: { main: { amount: '100.0', currency_code: 'EUR' } } } },
      store: { vrmLectures: { ['ess' + UID]: [...plein, ...plein] }, vrmDeclencheurs: { [UID]: { argent: { at: T0 - MIN, tx: '7001', essai: 0 } } } }, vinted: vintedDuJour(etat) });
    vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
    f.ctx.__decalage = 0; f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
    await f.ctx.declencheursTick();
    const wal = () => f.j.vinted.filter((x) => /wallet/.test(x.chemin)).length;
    dit(wal() === 0, '8. budget de l’essentiel plein (40, son compte : 5.806) : le porte-monnaie n’est PAS lu', `${wal()} lecture(s)`);
    dit(!!(f.store.vrmDeclencheurs && f.store.vrmDeclencheurs[UID] && f.store.vrmDeclencheurs[UID].argent), '8. le déclencheur est GARDÉ (« pas su » ne vaut pas « fait »)', JSON.stringify(f.store.vrmDeclencheurs));
    await f.ctx.declencheursTick();
    dit(wal() === 0, '8. pas de nouvel essai avant 2 min');
    f.store.vrmLectures = {}; f.ctx.__decalage = 3 * MIN;
    await f.ctx.declencheursTick();
    const b = f.lignes[`harvest_${UID}_billing`];
    dit(wal() === 1 && b && b.payload && b.payload.main && b.payload.main.amount === '222.0', '8. le budget revenu : UNE lecture, le solde neuf est rangé', `${wal()} lecture(s), solde ${b && b.payload && b.payload.main && b.payload.main.amount}`);
    dit(!(f.store.vrmDeclencheurs && f.store.vrmDeclencheurs[UID] && f.store.vrmDeclencheurs[UID].argent), '8. le déclencheur est effacé seulement maintenant');
    f.ctx.__decalage = 10 * MIN; await f.ctx.declencheursTick();
    dit(wal() === 1, '8. jamais deux fois : plus rien ne part ensuite');
  });

  console.log('\n── 7. La règle seule (champs machine, changement d’état, récence)');
  await essaie('regle', async () => {
    const f = faireFond({ src: SRC });
    const R = f.ctx.declencheursTransition, F = f.ctx.moissonDueFilet;
    if (typeof R !== 'function' || typeof F !== 'function') { dit(false, '7. `declencheursTransition` et `moissonDueFilet` existent'); return; }
    const t = T0, rec = T0 - MIN;
    const tx = (s, ss, cote = 'seller', titre = '') => ({ id: 1, status: s, user_side: cote, status_title: titre, shipment: ss == null ? null : { status: ss } });
    dit(JSON.stringify(R({ s: '230', ss: '400' }, tx(450), rec, t)) === '["argent"]', '7. vente 230 → 450 ⇒ argent');
    dit(R({ s: '450', ss: '' }, tx(450), rec, t).length === 0, '7. déjà 450 ⇒ rien (jamais deux fois)');
    dit(JSON.stringify(R(null, tx(230, 230), rec, t)) === '["bordereau"]', '7. vente neuve 230·230 ⇒ bordereau');
    dit(JSON.stringify(R({ s: '230', ss: '300' }, tx(230, 310, 'buyer'), rec, t)) === '["retrait"]', '7. achat 300 → 310 ⇒ retrait');
    dit(R({ s: '230', ss: '300' }, tx(230, 310, 'seller'), rec, t).length === 0, '7. une VENTE au point relais ne demande aucun code (c’est l’acheteur qui retire)');
    dit(R(null, tx(230, 400, 'seller', 'Commande finalisée'), rec, t).length === 0, '7. un TEXTE « finalisée » sans le code 450 ⇒ rien');
    dit(R(null, tx(450), T0 - 50 * H, t).length === 0, '7. une conversation vieille de plus de 48 h ⇒ rien (le rattrapage ne déclenche rien)');
    dit(R(null, tx(450), NaN, t).length === 0 && R(null, Object.assign(tx(450), { user_side: '' }), rec, t).length === 0, '7. « pas su » (heure ou côté illisible) ⇒ rien');
    dit(R(null, tx(510, 300), rec, t).length === 0 && R(null, tx(440), rec, t).length === 0, '7. annulée, retour ⇒ rien');
    dit(F(0, null, t, 0.5).due === true && F(t - 20 * MIN, null, t, 0.5).due === true, '7. veille jamais lue ou muette depuis 20 min ⇒ moisson due');
    dit(F(t - MIN, { prochain: t + H }, t, 0.5).due === false, '7. veille fraîche, filet dans 1 h ⇒ la moisson attend');
    dit(F(t - MIN, { prochain: t - 1 }, t, 0.5).due === true, '7. filet échu ⇒ moisson due');
    dit(F(t - MIN, { prochain: t + 9 * H }, t, 0.5).due === true, '7. un filet rangé absurde (au-delà de 3 h) ⇒ moisson due (jamais bloquée)');
    const p = F(t - MIN, null, t, 0.5).poser;
    dit(p >= t + 2 * H && p <= t + 3 * H, '7. le filet suivant est tiré entre 2 et 3 h', fmt(p - t));
  });

  if (process.argv.includes('--chiffres')) console.log(JSON.stringify(chiffres));
  console.log(`\n${ko ? '❌' : '✅'} audit-lecture-evenement : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
