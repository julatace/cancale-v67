require('./bancs/_garde-reseau.cjs');   // rien ne joint la vraie base
require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : hors de la décision jugée ici
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE « BILAN DU DIMANCHE », EXÉCUTÉ (node scripts/audit-bilan-dimanche.cjs)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : chaque dimanche soir, une notification (et l'écran qu'elle
// ouvre) donne : vendu cette semaine ; le bénéfice (avec sa couverture) ; ce qui
// dort ; 3 gestes pour la semaine. Réglable dans Paramètres → Notifications.
//
// §4.10 — une route serveur n'est vérifiée que si on l'EXÉCUTE : on lance le VRAI
// `api/ship-reminders.js` en `?moment=soir` (le cron du soir, greffé : aucun cron
// de plus) sur une fausse base qui sert la VRAIE FORME (PostgREST : `select=`
// projeté, `meta->>`, `id=like.`, `owner=eq.`), un faux Web Push (rien ne part),
// et un dimanche 13 décembre 2026 à 20 h 10 (Paris) figé. On exige :
//   1. le bénéfice brut de la semaine (la publication `vrm_benefice_jours`, la
//      règle de Ma semaine) AVEC sa couverture « (2 sur 3) », jamais « au moins » ;
//   2. la couverture tient aussi quand la publication est en retard sur les
//      ventes (2 ventes publiées, 3 vendues ⇒ « sur 3 », jamais présenté complet) ;
//   3. « 2 colis à envoyer · +2 gestes », tirés de faits LUS (colis, prix d'achat, qui dorment),
//      et la réponse du cron les nomme (sans montant) ;
//   4. publication absente ⇒ PAS de bénéfice écrit (jamais « 0 € ») ;
//   5. `main` illisible ⇒ ni bénéfice ni geste tiré d'elle ;
//   6. tout illisible ⇒ RIEN envoyé, rien mémorisé ;
//   7. jamais `select=data` sur `main` (§4.4) : chaque lecture de `main` projette ;
//   8. « Bilan du dimanche » coupé ⇒ rien ; « Rappels » coupé avant ⇒ coupé aussi
//      (héritage) ; rallumé d'un toucher ⇒ il repart ;
//   9. un samedi soir ⇒ rien ;
//  10. la règle des gestes est fermée (colis, prix, dorment), la même pour l'écran
//      (`gestesPourEcran`, src/maSemaine.js) et pour le serveur (`gestesDuBilan`) ;
//      un fait pas su ne donne aucun geste.
// Aucune fixture réelle : tout est inventé ici, rien ne quitte la machine.
require('./_source-app.cjs').brancher();
const path = require('path');
const RACINE = path.join(__dirname, '..');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };

process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.CRON_SECRET = 'cle-banc-cron';
const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

// ── Dimanche 13 décembre 2026, 20 h 10 à Paris (heure d'hiver) ──────────────
const DIM = Date.parse('2026-12-13T19:10:00Z'), SAM = Date.parse('2026-12-12T19:10:00Z');
const J = 86400000;
const MAR = Date.parse('2026-12-08T10:00:00Z'), MER = Date.parse('2026-12-09T10:00:00Z'), VEN = Date.parse('2026-12-11T10:00:00Z');
const AVANT = Date.parse('2026-11-28T10:00:00Z');
const CAPTE = new Date(DIM - 3 * 3600000).toISOString();   // lu cet après-midi : semaine complète
const jourDe = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(t));
// Une journée publiée par l'écran Ventes (`vrm_benefice_jours.jours`, centimes ; BENEF_CHAMPS).
const jour = (n, ca, nCout, cout, caCouvert) => ({ n, ca, frais: 0, nCout, cout, caCouvert, fraisCouverts: 0, fraisInconnus: 0 });

const vendeurs = () => ({
  A: {
    subs: [{ endpoint: 'https://fcm.googleapis.com/A1', keys: {} }], prefs: null,
    comptes: [{ vinted_user_id: '11', login: 'vendeuse_a' }],
    main: {
      vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {},
      vrm_paires_dorment: { n: 5, total: 20, datesKnown: 20, at: DIM - 2 * J },
      // 3 ventes dans la semaine, 2 au prix d'achat connu : 41 − 20 + 30 − 12 = 39 € de brut, « 2 sur 3 ».
      vrm_benefice_jours: { at: DIM - 3600000, jours: {
        [jourDe(MAR)]: jour(1, 4100, 1, 2000, 4100),
        [jourDe(MER)]: jour(1, 2350, 0, 0, 0),
        [jourDe(VEN)]: jour(1, 3000, 1, 1200, 3000),
        [jourDe(AVANT)]: jour(1, 9900, 1, 100, 9900),   // hors semaine : jamais compté
      } },
    },
    ventes: { 11: { cap: CAPTE, txns: ['102', '106'], orders: [
      { transaction_id: 101, status: 'Commande finalisée', date: new Date(MAR).toISOString(), price: { amount: '41.0', currency_code: 'EUR' } },
      { transaction_id: 102, status: 'Le paiement a été validé', date: new Date(MER).toISOString(), price: { amount: '23.5' }, transaction_user_status: 'needs_action' },
      { transaction_id: 106, status: 'Le paiement a été validé', date: new Date(VEN).toISOString(), price: { amount: '30' }, transaction_user_status: 'needs_action' },
      { transaction_id: 103, status: 'Commande finalisée', date: new Date(AVANT).toISOString(), price: { amount: '99' } },
    ] } },
    txn: [{ tx: '101', s: '450', su: new Date(MER).toISOString() }],
    lbc: {}, ebay: [],
  },
  // B : aucune publication du bénéfice, rien qui dort de connu.
  B: {
    subs: [{ endpoint: 'https://fcm.googleapis.com/B1', keys: {} }], prefs: null,
    comptes: [{ vinted_user_id: '22', login: 'vendeur_b' }],
    main: { vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {} },
    ventes: { 22: { cap: CAPTE, txns: [], orders: [
      { transaction_id: 201, status: 'Commande finalisée', date: new Date(MAR).toISOString(), price: { amount: '77' } },
    ] } },
    txn: [{ tx: '201', s: '450', su: new Date(MER).toISOString() }],
    lbc: {}, ebay: [],
  },
});

// ── La fausse base (la forme de PostgREST) ───────────────────────────────────
let V, memos, lus, pannes;
const reset = () => { V = vendeurs(); memos = {}; lus = []; pannes = new Set(); pushes.length = 0; };
const rep = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const chemin = (obj, p) => p.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function projette(ligne, select) {
  if (!select || select === '*') return ligne;
  const out = {};
  for (const item of select.split(',')) {
    const [alias, expr] = item.includes(':') ? item.split(/:(.+)/) : [item, item];
    const morceaux = expr.split(/->>?/);
    const base = morceaux.shift();
    let v = base === 'meta' ? ligne.meta : base === 'data' ? ligne.data : ligne[base];
    if (morceaux.length) v = chemin(v, morceaux);
    if (/->>/.test(expr) && v != null && typeof v === 'object') v = JSON.stringify(v);
    if (/->>/.test(expr) && v != null && typeof v !== 'object') v = String(v);
    out[alias] = v === undefined ? null : v;
  }
  return out;
}
const lignesDe = (o) => {
  const v = V[o]; if (!v) return [];
  const L = [{ id: 'main', data: v.main }];
  for (const [uid, x] of Object.entries(v.ventes)) L.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: x.cap, payload: { my_orders: x.orders }, resume: { txns: x.txns } } });
  for (const t of v.txn) L.push({ id: `harvest_${v.comptes[0].vinted_user_id}_txn_${t.tx}`, meta: { id: t.tx, status: t.s, status_updated_at: t.su }, data: {} });
  L.push({ id: 'lbc_ventes', data: { ventes: v.lbc } });
  L.push({ id: 'ebay_orders', data: { orders: v.ebay } });
  L.push({ id: 'push_subs', data: { subs: v.subs } });
  if (v.prefs) L.push({ id: 'push_prefs', data: v.prefs });
  for (const [id, data] of Object.entries(memos[o] || {})) L.push({ id, data });
  return L;
};
const filtreId = (id, q) => {
  const eq = /(?:^|&)id=eq\.([^&]+)/.exec(q), like = /(?:^|&)id=like\.([^&]+)/.exec(q);
  if (eq) return id === eq[1];
  if (like) return require('./_like.cjs').likeRegex(like[1]).test(id);
  return true;
};
global.fetch = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url)), m = opts.method || 'GET';
  if (!u.includes('/rest/v1/')) return rep({}, 404);
  const [table, q = ''] = u.split('/rest/v1/')[1].split('?');
  const own = (/(?:^|&)owner=eq\.([^&]+)/.exec(q) || [])[1] || null;
  if (m === 'POST' && table === 'app_data') {
    for (const l of JSON.parse(opts.body || '[]')) {
      if (pannes.has(`ecrire:${l.owner}:${l.id}`)) return rep('<html>522</html>', 522);
      (memos[l.owner] = memos[l.owner] || {})[l.id] = l.data;
    }
    return rep('', 201);
  }
  if (m === 'PATCH' && table === 'app_data') return rep([], 200);
  lus.push(u);
  const select = (/(?:^|&)select=([^&]+)/.exec(q) || [])[1] || '';
  if (table === 'app_data' && /select=owner&limit=1/.test(q)) return rep([{ owner: 'A' }]);
  if (table === 'app_data' && /id=eq\.main/.test(q) && !own) return rep(Object.keys(V).map((o) => projette({ owner: o, id: 'main', data: V[o].main }, select)));
  if (!own) return rep({ message: 'lecture sans vendeur' }, 400);
  for (const p of pannes) { const [o, motif] = p.split(':'); if (o === own && (table + '?' + q).includes(motif)) return rep('<html>522</html>', 522); }
  if (table === 'vinted_accounts') return rep((V[own] ? V[own].comptes : []).map((c) => projette(c, select)));
  if (table !== 'app_data') return rep([]);
  return rep(lignesDe(own).filter((l) => filtreId(l.id, q)).map((l) => projette({ ...l, owner: own }, select)));
};
const res = () => ({ code: null, corps: null, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, setHeader() {}, end() { return this; } });
const vraiNow = Date.now;

(async () => {
  reset();
  let cron;
  try { cron = (await import('file://' + path.join(RACINE, 'api', 'ship-reminders.js'))).default; } catch (e) { dit(false, 'api/ship-reminders.js se charge', e.message); }
  const soir = async (t) => { Date.now = () => t; try { const r = res(); await cron({ method: 'GET', headers: { authorization: 'Bearer cle-banc-cron' }, query: { moment: 'soir' } }, r); return r; } finally { Date.now = vraiNow; } };
  const bilansDe = (o) => pushes.filter((p) => /^bilan-/.test(p.tag || '') && p.endpoint.includes('/' + o));
  const corps = (o) => String((bilansDe(o)[0] || {}).body || '').replace(/\s+/g, ' ');
  const reponseDe = (r, o) => {
    const c = r && r.corps;
    const L = c && (Array.isArray(c.vendeurs) ? c.vendeurs : Array.isArray(c.bilans) ? c.bilans : Array.isArray(c.resultats) ? c.resultats : null);
    const x = L ? L.find((v) => v && v.owner === o) : null;
    return x ? (x.bilan || (x.resultat && x.resultat.bilan) || null) : null;
  };

  console.log('── 1-3. Dimanche soir : vendu, bénéfice brut avec sa couverture, 3 gestes');
  await essaie('dimanche', async () => {
    reset();
    const r = await soir(DIM);
    const a = bilansDe('A');
    dit(a.length === 1, 'un bilan pour A, sur SON appareil', `${a.length} · code ${r.code}`);
    const c = corps('A');
    dit(/3 ventes/.test(c), 'vendu : les 3 ventes de la semaine (ventesFaites)', c);
    dit(/bénéfice brut 39 € \(2 sur 3\)/.test(c), 'bénéfice brut 39 € (41 − 20 + 30 − 12), sa couverture « (2 sur 3) » — la vente d’avant la semaine n’y est pas', c);
    dit(!/au moins[^·]*bénéfice|bénéfice[^·]*au moins/i.test(c), 'jamais « au moins » devant un bénéfice (src/beneficeNoms.js)');
    dit(/2 colis à envoyer · \+2 gestes/.test(c), 'les gestes : les 2 colis d’abord (le plus urgent, la règle du 7 déc.), puis « +2 gestes » (prix d’achat, qui dorment)', c);
    dit(c.length <= 90, 'le corps tient en 90 caractères (la règle de rédaction)', String(c.length));
    dit(a[0] && a[0].url === '/?tab=semaine&lundi=2026-12-07', 'le toucher ouvre « Ma semaine » sur CETTE semaine (lundi 7 déc.)', a[0] && a[0].url);
    const b = reponseDe(r, 'A');
    if (b && typeof b === 'object') {
      dit(Array.isArray(b.gestes) && b.gestes.join(',') === 'colis,prix,dorment' && b.benefice === 'partiel', 'la réponse du cron nomme les gestes et l’état du bénéfice, sans montant', JSON.stringify(b));
      dit(!/39|41|23[.,]5/.test(JSON.stringify(b)), 'aucun montant dans la réponse du cron');
    } else dit(!!(r.corps && JSON.stringify(r.corps).includes('"gestes":["colis","prix","dorment"]')), 'la réponse du cron nomme les gestes (colis, prix, dorment)', JSON.stringify(r.corps || {}).slice(0, 300));
    const mains = lus.filter((u) => /id=eq\.main/.test(u));
    dit(mains.length > 0 && mains.every((u) => { const s = (/(?:^|[?&])select=([^&]+)/.exec(u) || [])[1] || ''; return s && s !== 'data' && s !== '*' && !/(^|,)data(,|$)/.test(s); }),
      '§4.4 : chaque lecture de `main` est PROJETÉE (jamais select=data)', mains.find((u) => !/select=[^&]*->/.test(u)) || `${mains.length} lectures`);
    dit(mains.some((u) => /vrm_benefice_jours:data->vrm_benefice_jours/.test(u)), 'la publication du bénéfice est lue par projection de sa seule clé');
  });

  console.log('\n── 2. Publication en retard sur les ventes : la couverture se dit');
  await essaie('retard', async () => {
    reset();
    V.A.main.vrm_benefice_jours = { at: DIM - 4 * J, jours: { [jourDe(MAR)]: jour(1, 4100, 1, 2000, 4100), [jourDe(MER)]: jour(1, 2350, 1, 1000, 2350) } };
    await soir(DIM);
    const c = corps('A');
    dit(/bénéfice brut 34,50 € \(2 sur 3\)/.test(c), 'publiée mercredi (2 ventes, prix connus) mais 3 vendues : « (2 sur 3) », jamais présenté complet', c);
  });

  console.log('\n── 4. Publication absente : aucun bénéfice écrit');
  await essaie('absente', async () => {
    reset();
    await soir(DIM);
    const c = corps('B');
    dit(bilansDe('B').length === 1, 'B reçoit son bilan');
    dit(!/bénéfice/i.test(c) && !/0 €/.test(c), 'B n’a pas de publication : ni « bénéfice », ni « 0 € »', c);
    dit(!/geste/.test(c), 'B : aucun fait à geste (rien à envoyer, rien qui dort de connu) ⇒ aucun « geste »', c);
  });

  console.log('\n── 5. `main` illisible : ni bénéfice, ni geste tiré d’elle');
  await essaie('main KO', async () => {
    reset(); pannes.add('A:id=eq.main');
    await soir(DIM);
    const c = corps('A');
    dit(!/bénéfice/i.test(c) && !/qui dor/.test(c) && !/geste/.test(c), '`main` illisible chez A ⇒ aucun bénéfice, aucun « qui dorment », aucun geste', c || '(rien envoyé)');
  });

  console.log('\n── 6. Lecture KO ⇒ rien d’envoyé');
  await essaie('tout KO', async () => {
    reset(); for (const m of ['orders_sold', 'lbc_ventes', 'ebay_orders', 'vinted_accounts', 'id=eq.main']) pannes.add('A:' + m);
    await soir(DIM);
    dit(bilansDe('A').length === 0 && !((memos.A || {}).bilan_semaine_dedup), 'tout illisible chez A ⇒ RIEN envoyé, rien mémorisé (le lundi rattrape)');
    dit(bilansDe('B').length === 1, '… B, lu, reçoit le sien');
  });
  await essaie('mémo KO', async () => {
    reset(); pannes.add('A:bilan_semaine_dedup');
    await soir(DIM);
    dit(bilansDe('A').length === 0, 'le mémo de la semaine illisible ⇒ rien (pas su s’il est déjà parti)');
  });

  console.log('\n── 8. Le réglage « Bilan du dimanche » (Paramètres → Notifications)');
  await essaie('éteint', async () => {
    reset(); V.A.prefs = { familles: { bilan: false } };
    await soir(DIM);
    dit(bilansDe('A').length === 0 && bilansDe('B').length === 1, '« Bilan du dimanche » éteint chez A ⇒ rien pour A ; B reçoit le sien');
  });
  await essaie('héritage', async () => {
    reset(); V.A.prefs = { familles: { rappels: false } };
    await soir(DIM);
    dit(bilansDe('A').length === 0, 'il avait coupé « Rappels » (où vivait le bilan) ⇒ le bilan reste coupé');
  });
  await essaie('rallumé', async () => {
    reset(); V.A.prefs = { familles: { rappels: false, bilan: true } };
    await soir(DIM);
    dit(bilansDe('A').length === 1, 'rallumé d’un toucher (familles.bilan = true) ⇒ il repart, « Rappels » restant coupé');
  });

  console.log('\n── 9. Un samedi soir');
  await essaie('samedi', async () => {
    reset();
    await soir(SAM);
    dit(pushes.filter((p) => /^bilan-/.test(p.tag || '')).length === 0, 'samedi soir : aucun bilan');
  });

  console.log('\n── 10. Une règle des gestes, fermée, la même pour l’écran et le serveur');
  await essaie('règle', async () => {
    const G = await import('file://' + path.join(RACINE, 'src', 'gestesSemaine.js'));
    const B = await import('file://' + path.join(RACINE, 'api', '_lib', 'bilan-semaine.js'));
    const M = await import('file://' + path.join(RACINE, 'src', 'maSemaine.js'));
    dit(JSON.stringify(G.GESTES_SEMAINE) === '["colis","prix","dorment"]', 'la liste des gestes est fermée : colis, prix d’achat, qui dorment (aucun geste refusé en §3)');
    const faits = { colis: { n: 2, auMoins: false }, brut: { n: 3, nCout: 2 }, dorment: { etat: 'su', n: 5, auMoins: false } };
    const ecran = M.gestesPourEcran(faits).liste;
    const serveur = B.gestesDuBilan({ colis: { etat: 'su', n: 2 }, benefice: { prix: 1 }, dorment: faits.dorment });
    dit(JSON.stringify(ecran) === JSON.stringify(serveur.filter((g) => g.id !== 'prix')) && serveur.length === 3 && ecran.length === 2,
      'mêmes faits ⇒ mêmes gestes ; l’écran laisse le prix d’achat à la tuile « Bénéfice brut » (§7 : un nombre, une place)', JSON.stringify(ecran));
    const manque = M.gestesPourEcran({ colis: { n: 0 }, brut: { n: 3, nCout: 2 }, dorment: { etat: 'su', n: 0 } });
    dit(manque.liste.length === 0 && manque.sus === false, 'un prix d’achat manque ⇒ « rien d’urgent » n’est PAS dit (la tuile le réclame)');
    const pasSu = M.gestesPourEcran({ colis: { n: null }, brut: { n: null, nCout: null }, dorment: { etat: 'pas-su', n: null } });
    dit(pasSu.liste.length === 0 && pasSu.sus === false, 'faits pas sus ⇒ aucun geste, et « rien d’urgent » n’est PAS dit');
    // (29 déc., revue Aujourd'hui) la publication n'a compté AUCUNE vente de la semaine (`publication`, n = nCout = 0) ou pas toutes :
    // combien de prix manquent n'est pas su ⇒ jamais « rien d'urgent ».
    const pub0 = M.gestesPourEcran({ colis: { n: 0 }, brut: { valeur: null, raison: 'publication', n: 0, nCout: 0 }, dorment: { etat: 'su', n: 0 } });
    const pubPart = M.gestesPourEcran({ colis: { n: 0 }, brut: { valeur: 20, partiel: true, n: 1, nCout: 1, nonComptees: true }, dorment: { etat: 'su', n: 0 } });
    dit(pub0.sus === false && pubPart.sus === false, 'ventes pas (toutes) comptées par la publication ⇒ « rien d’urgent » n’est PAS dit', JSON.stringify({ pub0, pubPart }));
    const vieux = G.gestesSemaine({ colis: { n: null }, prix: null, dorment: { etat: 'pas-su', n: 7 } });
    dit(vieux.length === 0, 'une publication « qui dorment » pas sue (trop vieille) ne donne aucun geste, même avec un nombre', JSON.stringify(vieux));
    const rien = M.gestesPourEcran({ colis: { n: 0 }, brut: { n: 2, nCout: 2 }, dorment: { etat: 'su', n: 0 } });
    dit(rien.liste.length === 0 && rien.sus === true, 'tout lu, rien à faire ⇒ « rien d’urgent » peut se dire');
    const be = B.beneficeSemaine(undefined, { lundi: '2026-12-07', dimanche: '2026-12-13' }, null);
    dit(be.etat === 'pas-su' && be.prix === null, 'publication illisible ⇒ bénéfice « pas su », aucun prix réclamé');
    const be0 = B.beneficeSemaine({ jours: {} }, { lundi: '2026-12-07', dimanche: '2026-12-13' }, { etat: 'su', n: 2 });
    dit(be0.etat === 'pas-su', 'publication sans aucune vente de la semaine alors qu’il a vendu ⇒ « pas su », jamais 0 €');
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
