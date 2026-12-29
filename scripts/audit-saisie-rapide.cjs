// ════════════════════════════════════════════════════════════════════════════
//  SAISIE RAPIDE (11 nov.) — trois choses validées par Julien, EXÉCUTÉES :
//   P  le prix d'achat demandé le jour de la vente (src/prixAchatVente.js) :
//      seulement une vente PROUVÉE, sans prix, de moins de 3 jours ; texte « Vendu
//      80 € · N°124 » ; regroupée ; jamais la nuit (Paris) ;
//   S  la route /api/push, action `prixachat` (api/_lib/prix-achat-demande.js),
//      exécutée sur une base servie (src/exempleBase.js) : la transaction RELUE,
//      une notification une seule fois par vente (trois appels en même temps ⇒
//      une), jamais pour une vente non prouvée, jamais la nuit, famille coupée ⇒ rien ;
//   V  « Vendu ailleurs » (src/venteAilleurs.js) : le geste (décision datée, sortie
//      du stock, case libérée, N° gardé, « Annuler » rend l'état exact), et LES
//      règles des totaux (`ventesDeclarables`, `ventesFaites` du miroir serveur
//      identique à l'app, `ventesAutresBenefice` et `ventesAilleursDe` lues dans
//      App.jsx) : comptée UNE fois, au bon mois, jamais en double avec la vente
//      Vinted de la même annonce ;
//   R  la voix (src/rechercheVocale.js) : « vendues en octobre » ⇒ le mois ;
//      « numéro 124 », « N 124 », « Nike taille 42 » inchangés.
//  `--prouve` : chaque règle réaffaiblie doit faire passer l'audit au ROUGE.
//  Données inventées seulement (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const UID = '11111111-2222-3333-4444-555555555555';
const JOUR = '2026-11-11T11:00:00Z';                 // 12 h à Paris
const NUIT = '2026-11-11T22:30:00Z';                 // 23 h 30 à Paris
const MAINT = Date.parse(JOUR);

// Les mutations : [fichier, avant, après]. Chacune doit rendre l'audit ROUGE.
const MUTATIONS = {
  prix_connu_ignore: ['src/prixAchatVente.js', '    if (prixConnu(f, prixDe)) continue;\n', ''],
  fenetre_ignoree: ['src/prixAchatVente.js', 'maintenant - ts > FENETRE_MS || ', ''],
  nuit_jamais: ['src/prixAchatVente.js', '  return h >= 22 || h < 8;', '  return false;'],
  serveur_sans_preuve: ['api/_lib/prix-achat-demande.js', 'const vraies = demandees.filter((v) => ok.has(v.tx));', 'const vraies = demandees;'],
  serveur_sans_memoire: ['api/_lib/prix-achat-demande.js', 'reservees = aDemander(d || {}, vraies).slice(0, MAX_GROUPE);', 'reservees = vraies.slice(0, MAX_GROUPE);'],
  serveur_demi_liste: ['api/_lib/prix-achat-demande.js', '  return complet ? out : null;\n}\nexport async function demandesDuCron', '  return out;\n}\nexport async function demandesDuCron'],
  serveur_nuit: ['api/_lib/prix-achat-demande.js', "  if (estNuitParis(instant())) return { status: 200, envoye: false, n: 0, raison: 'nuit' };\n", ''],
  ailleurs_double_vinted: ['src/venteAilleurs.js', '    if (vendusVinted && typeof vendusVinted.has === \'function\' && vendusVinted.has(String(id))) continue;\n', ''],
  ailleurs_date_ignoree: ['src/venteAilleurs.js', "const t = DATE_OK.test(str(d.date)) ? Date.parse(str(d.date) + 'T12:00:00') : Date.parse(str(d.at));", 'const t = Date.parse(str(d.at));'],
  ailleurs_pas_du_stock: ['src/venteAilleurs.js', '  if (!dedans) ops.push(', '  if (false) ops.push('],
  regle_sans_main: ['api/_lib/ventes-regle.js', "    if (garde(l)) lignes.push(place(l));\n  }\n  return { lignes, aDater, ecartees, exclues", "  }\n  return { lignes, aDater, ecartees, exclues"],
  bilan_sans_main: ['api/_lib/bilan-semaine.js', '  const vf = ventesFaites({ vinted, lbc, ebay, vestiaire, cachee, excluAutre, main });', '  const vf = ventesFaites({ vinted, lbc, ebay, vestiaire, cachee, excluAutre });'],
  cron_sans_preuve: ['api/_lib/prix-achat-demande.js', "if (m && r.it && etat && classifyOrderStatus(etat) !== 'cancelled') paires.push(", 'if (m && r.it) paires.push('],
  cron_nuit: ['api/_lib/prix-achat-demande.js', "  if (estNuitParis(maintenant)) return { status: 200, envoye: false, n: 0, raison: 'nuit' };\n  const [main, txn, ventesL]", '  const [main, txn, ventesL]'],
  voix_mois_absent: ['src/rechercheVocale.js', '  const i = MOIS.indexOf(m[1]);\n  if (i < 0) return null;\n  const now', '  const i = MOIS.indexOf(m[1]);\n  if (i >= 0) return null;\n  const now'],
};

// Un module ESM chargé depuis une copie (éventuellement mutée) posée À CÔTÉ de
// l'original (ses imports relatifs restent justes), effacée aussitôt.
async function charger(fichier, mut) {
  const src = lire(fichier);
  if (!mut || mut[0] !== fichier) return import('file://' + path.join(R, fichier) + '?v=' + Math.random());
  if (!src.includes(mut[1])) throw new Error('mutation introuvable dans ' + fichier);
  const f = path.join(R, path.dirname(fichier), `.mut-${process.pid}-${Math.random().toString(36).slice(2)}-${path.basename(fichier)}`);
  fs.writeFileSync(f, src.replace(mut[1], mut[2]));
  try { return await import('file://' + f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

// Une déclaration `const nom = … ;` lue dans App.jsx (texte exact), à exécuter.
function declaration(src, nom) {
  const i = src.indexOf(`const ${nom} = `);
  if (i < 0) throw new Error(nom + ' absent d’App.jsx');
  let j = src.indexOf('\n};\n', i);
  return src.slice(i, j + 3);
}

async function audit(mut, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d != null ? ' — ' + d : '')); };
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — a levé', String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };
  const P = await charger('src/prixAchatVente.js', mut);
  const PT = await import('file://' + path.join(R, 'src', 'prixAchatTexte.js'));   // (24 déc.) le texte de la demande vit à part (budget-vitesse)
  const V = await charger('src/venteAilleurs.js', mut);
  const RV = await charger('src/rechercheVocale.js', mut);
  const G = await import('file://' + path.join(R, 'src', 'gesteAnnulable.js'));

  // ── P · la règle de la demande ──────────────────────────────────────────
  await essaie('P', async () => {
    const h = (n) => new Date(MAINT - n * 3600e3).toISOString();
    const ventes = [
      { transaction_id: 7001, price: { amount: '80.0', currency_code: 'EUR' }, date: h(2), status: 'Bordereau envoyé' },
      { transaction_id: 7002, price: { amount: '55.5' }, date: h(5), status: 'Commande finalisée' },
      { transaction_id: 7003, price: { amount: '40' }, date: h(4), status: 'Bordereau envoyé' },
      { transaction_id: 7004, price: { amount: '30' }, date: h(100), status: 'Commande finalisée' },
      { transaction_id: 7005, price: { amount: '30' }, date: h(1), status: 'Remboursement effectué' },
      { transaction_id: 7006, price: { amount: '30' }, date: h(1), status: 'Bordereau envoyé' },
      { transaction_id: 7007, price: { amount: '30' }, date: h(1), status: 'Bordereau envoyé' },
    ];
    const fiches = { a1: { numero: '124' }, a2: { numero: 'B12' }, a3: { numero: '9', buyPrice: '20' }, a4: { numero: '5' }, a5: { numero: '6' }, a6: { numero: '7', buyFromId: 'tx-achat' }, a7: { numero: '' } };
    const paires = [['7001', 'a1'], ['7002', 'a2'], ['7003', 'a3'], ['7004', 'a4'], ['7005', 'a5'], ['7006', 'a6'], ['7007', 'a7']].map(([tx, item]) => ({ tx, uid: '111', item }));
    const args = { paires, ventes, fiches, prixDe: (f) => (f.buyPrice != null && f.buyPrice !== '' ? Number(f.buyPrice) : null), annulee: (o) => /rembours|annul/i.test(o.status), montant: (o) => Number(o.price.amount), maintenant: MAINT };
    const l = P.ventesSansPrix(args);
    dit(JSON.stringify(l.map((v) => v.tx)) === '["7001","7002"]', 'P1 seules les ventes prouvées, sans prix, de moins de 3 jours, avec un N° (7001, 7002)', JSON.stringify(l.map((v) => v.tx)));
    const sansPreuve = P.ventesSansPrix({ ...args, paires: paires.filter((p) => p.tx !== '7001') });
    dit(!sansPreuve.some((v) => v.tx === '7001'), 'P2 une vente lue mais NON prouvée n\'est jamais demandée');
    const t1 = PT.texteDemande([l[0]]);
    dit(t1 && t1.title === 'Vendu 80 € · N°124' && /saisir ton prix d[’']achat/.test(t1.body), 'P3 « Vendu 80 € · N°124 » + le geste « saisir ton prix d’achat » (15 nov.)', JSON.stringify(t1));
    { const tp = PT.texteDemande([{ num: '124', eur: 80, titre: 'Nike Air Max 1 blanche' }]);
      dit(tp && tp.title === 'Vendu 80\u00a0€ · Nike Air Max 1 blanche' && /^N°124 · /.test(tp.body) && tp.title.length <= 40 && tp.body.length <= 90, 'P3b (15 nov.) avec le nom de la paire : « Vendu 80 € · Nike Air Max 1 blanche » / « N°124 · touche pour saisir… »', JSON.stringify(tp)); }
    const t2 = PT.texteDemande(l);
    dit(t2 && /^2 ventes sans prix d’achat$/.test(t2.title) && /N°124, N°B12/.test(t2.body), 'P4 deux ventes en même temps ⇒ UN texte qui les regroupe', JSON.stringify(t2));
    dit(P.estNuitParis(Date.parse(NUIT)) === true && P.estNuitParis(Date.parse('2026-11-11T06:30:00Z')) === true && P.estNuitParis(MAINT) === false && P.estNuitParis(Date.parse('2026-07-11T20:30:00Z')) === true,
      'P5 la nuit, heure de Paris (22 h – 8 h, hiver comme été)');
    const memo = P.reserver({}, ['7001'], MAINT);
    dit(P.aDemander(memo, l).map((v) => v.tx).join() === '7002', 'P6 une vente déjà demandée ne l\'est plus');
    dit(P.lienDemande(['7001', '7002']) === '/?tab=journee&cible=prixachat&tx=7001_7002' && JSON.stringify(P.txsDuLien('?tab=journee&cible=prixachat&tx=7001_7002')) === '["7001","7002"]', 'P7 le toucher ouvre la feuille de CES ventes (identités dans l\'adresse)');
  });

  // ── S · la route, exécutée ─────────────────────────────────────────────
  await essaie('S', async () => {
    process.env.SUPABASE_URL = 'https://banc.supabase.test';
    process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
    process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
    const webpush = require(path.join(R, 'node_modules', 'web-push'));
    const pushes = [];
    webpush.setVapidDetails = () => {};
    webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };
    const { servirTable } = await import('file://' + path.join(R, 'src', 'exempleBase.js'));
    let tables;
    const ligne = (id, data) => ({ id, owner: UID, data, updated_at: new Date(MAINT).toISOString() });
    const txn = (uid, tx, item, titre) => ligne(`harvest_${uid}_txn_${tx}`, { capturedAt: new Date(MAINT).toISOString(), payload: { transaction: { id: Number(tx), item_id: Number(item), status: 300, status_title: titre } } });
    const SUB = ligne('push_subs', { subs: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/banc', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } }], rev: 1 });
    const remettre = (rows) => { tables = { app_data: { lignes: [SUB, ...rows] } }; pushes.length = 0; };
    const fetchAvant = global.fetch;
    let lectures = 0;
    global.fetch = async (url, opts = {}) => {
      const u = new URL(String(url));
      if (u.pathname === '/rest/v1/app_data' && (opts.method || 'GET').toUpperCase() === 'GET' && /harvest_|id=eq\.main/.test(decodeURIComponent(u.search))) lectures++;
      const rep = (b, s = 200) => new Response(typeof b === 'string' ? b : JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
      if (u.pathname === '/auth/v1/user') return rep({ id: UID, email: 'vendeuse@exemple.test', created_at: '2025-01-10T10:00:00Z' });
      if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
      const t = u.pathname.replace('/rest/v1/', '');
      if (!tables[t]) return rep([]);
      let corps = null; try { corps = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
      // La vraie forme de PostgREST : `resolution=ignore-duplicates` n'écrase JAMAIS une ligne
      // qui existe (rien n'est rendu) — sans quoi deux appareils créeraient chacun « sa » mémoire.
      const pref = String((opts.headers || {}).Prefer || '');
      if ((opts.method || '').toUpperCase() === 'POST' && /ignore-duplicates/.test(pref) && Array.isArray(corps) && corps.every((l) => tables[t].lignes.some((x) => x.id === l.id))) return rep([]);
      const x = servirTable(tables[t], { methode: (opts.method || 'GET').toUpperCase(), url: u.pathname + u.search, entetes: opts.headers || {}, corps, owner: UID });
      return new Response(x.status === 204 || x.body == null ? null : JSON.stringify(x.body), { status: x.status, headers: x.headers });
    };
    const { contexteVendeur } = await import('file://' + path.join(R, 'api', '_lib', 'owner.js'));
    const S = await charger('api/_lib/prix-achat-demande.js', mut);
    const appel = (ventes) => contexteVendeur.run({ owner: UID }, () => S.notifierPrixAchat({ action: 'prixachat', ventes }));
    const memo = () => (tables.app_data.lignes.find((r) => r.id === 'vrm_prix_achat_demandes') || {}).data;
    const V1 = { tx: '7001', uid: '111', num: '124', eur: 80 };
    try {
      process.env.VRM_NOTIF_HORLOGE = JOUR;
      remettre([txn(111, 7001, 501, 'Bordereau envoyé')]);
      const r1 = await appel([V1]);
      dit(r1.status === 200 && pushes.length === 1 && pushes[0].title === 'Vendu 80\u00a0€ · N°124' && /saisir ton prix d[’']achat/.test(pushes[0].body) && /cible=prixachat&tx=7001/.test(pushes[0].url), 'S1 vente prouvée sans prix ⇒ UNE notification « Vendu 80 € · N°124 »', JSON.stringify([r1, pushes]));
      dit(!!(memo() && memo().demandes && memo().demandes['7001']), 'S1 la vente est notée « demandée » dans SA ligne');
      const r2 = await appel([V1]);
      dit(r2.raison === 'déjà demandé' && pushes.length === 1, 'S2 rappelée (autre appareil, rechargement) ⇒ rien de plus', String(pushes.length));
      remettre([txn(111, 7001, 501, 'Bordereau envoyé')]);
      await Promise.all([appel([V1]), appel([V1]), appel([V1])]);
      dit(pushes.length === 1, 'S3 trois appels en même temps ⇒ une seule notification', String(pushes.length));
      remettre([txn(111, 7001, 501, '')]);
      await appel([V1]);
      dit(pushes.length === 0 && !memo(), 'S4 une conversation (état vide) n\'est pas une vente ⇒ rien envoyé, rien noté', String(pushes.length));
      remettre([txn(111, 7001, 501, 'Remboursement effectué')]);
      await appel([V1]);
      dit(pushes.length === 0, 'S5 une vente revenue (remboursée) ⇒ rien', String(pushes.length));
      remettre([]);
      await appel([V1]);
      dit(pushes.length === 0, 'S6 une transaction absente de la base (le corps ment) ⇒ rien', String(pushes.length));
      process.env.VRM_NOTIF_HORLOGE = NUIT;
      remettre([txn(111, 7001, 501, 'Bordereau envoyé')]);
      const rN = await appel([V1]);
      dit(pushes.length === 0 && !memo() && rN.raison === 'nuit', 'S7 la nuit (23 h 30 à Paris) ⇒ rien envoyé, RIEN réservé (redemandée le jour)', JSON.stringify(rN));
      process.env.VRM_NOTIF_HORLOGE = JOUR;
      remettre([txn(111, 7001, 501, 'Bordereau envoyé'), ligne('push_prefs', { familles: { ventes: false } })]);
      await appel([V1]);
      dit(pushes.length === 0, 'S8 famille « Ventes » coupée dans ses réglages ⇒ rien', String(pushes.length));
      remettre([txn(111, 7001, 501, 'Bordereau envoyé'), txn(111, 7002, 502, 'Commande finalisée')]);
      await appel([V1, { tx: '7002', uid: '111', num: 'B12', eur: 55.5 }]);
      dit(pushes.length === 1 && /^2 ventes sans prix d’achat$/.test(pushes[0].title), 'S9 deux ventes en même temps ⇒ UNE notification regroupée', JSON.stringify(pushes.map((p) => p.title)));
      remettre([txn(222, 7001, 501, 'Bordereau envoyé')]);
      await appel([V1]);
      dit(pushes.length === 0, 'S10 la transaction d\'un AUTRE compte que celui nommé ⇒ rien', String(pushes.length));
      // ── K · le filet du cron (aucune app ouverte) : les MÊMES règles ──
      const MAINL = ligne('main', { vinted_annonce_numeros: { '501': { numero: '124' }, '502': { numero: '125', buyPrice: '30,00' }, '503': { numero: '126' } }, vinted_buyprice_by_num: {} });
      const VENDUES = ligne('harvest_111_orders_sold', { capturedAt: new Date(MAINT).toISOString(), payload: { my_orders: [
        { transaction_id: 7001, price: { amount: '80.0' }, date: new Date(MAINT - 2 * 3600e3).toISOString(), status: 'Bordereau envoyé' },
        { transaction_id: 7002, price: { amount: '50.0' }, date: new Date(MAINT - 2 * 3600e3).toISOString(), status: 'Bordereau envoyé' },
        { transaction_id: 7003, price: { amount: '40.0' }, date: new Date(MAINT - 2 * 3600e3).toISOString(), status: 'En cours' } ] } });
      const cron = () => contexteVendeur.run({ owner: UID }, () => S.demandesDuCron({ maintenant: Date.parse(process.env.VRM_NOTIF_HORLOGE || JOUR) }));
      remettre([MAINL, VENDUES, txn(111, 7001, 501, 'Bordereau envoyé'), txn(111, 7002, 502, 'Bordereau envoyé'), txn(111, 7003, 503, '')]);
      const k1 = await cron();
      dit(pushes.length === 1 && pushes[0].title === 'Vendu 80\u00a0€ · N°124', 'K1 cron, app fermée : UNE notification, la vente prouvée sans prix (pas celle qui a un prix, pas la conversation)', JSON.stringify([k1, pushes.map((p) => p.title)]));
      await cron();
      dit(pushes.length === 1, 'K2 le cron du soir après celui du matin ⇒ rien de plus (une fois par vente)', String(pushes.length));
      remettre([MAINL, VENDUES, txn(111, 7001, 501, 'Bordereau envoyé')]);
      await Promise.all([cron(), contexteVendeur.run({ owner: UID }, () => S.notifierPrixAchat({ ventes: [V1] }))]);
      dit(pushes.length === 1, 'K3 le cron et une app ouverte en même temps ⇒ une seule notification', String(pushes.length));
      process.env.VRM_NOTIF_HORLOGE = NUIT;
      remettre([MAINL, VENDUES, txn(111, 7001, 501, 'Bordereau envoyé')]);
      lectures = 0;
      const k4 = await cron();
      dit(pushes.length === 0 && !memo() && lectures === 0, 'K4 cron la nuit ⇒ rien envoyé, rien réservé', JSON.stringify(k4));
      process.env.VRM_NOTIF_HORLOGE = JOUR;
      remettre([MAINL, VENDUES, txn(111, 7001, 501, 'Remboursement effectué')]);
      const k5 = await cron();
      dit(pushes.length === 0 && k5.raison === 'aucune vente à demander', 'K5 cron : vente revenue (remboursée) ⇒ le cron ne la demande même pas', JSON.stringify(k5));
      remettre([MAINL, VENDUES, txn(111, 7003, 503, '')]);
      const k6 = await cron();
      dit(pushes.length === 0 && k6.raison === 'aucune vente à demander', 'K6 cron : une conversation (état vide) n\'est pas une vente', JSON.stringify(k6));
      // (2 déc., chasse aux bugs n°2) §4.5 : une famille qui remplit TOUTES les pages jusqu'au garde-fou (50 000 lignes)
      // n'a pas été lue en entier ⇒ « pas su » (503), jamais les 50 000 premières présentées comme la liste entière.
      {
        const servi = global.fetch;
        let pagesTxn = 0;
        global.fetch = async (url, opts = {}) => {
          const u = decodeURIComponent(String(url));
          const rg = String((opts.headers && (opts.headers.Range || opts.headers.range)) || '');
          if (/id=like\.harvest_%_txn_%/.test(u) && /^\d+-\d+$/.test(rg)) {
            pagesTxn++;
            const de = Number(rg.split('-')[0]);
            const lignes = Array.from({ length: 1000 }, (_, i) => ({ id: `harvest_111_txn_${900000 + de + i}`, it: String(600000 + de + i), ti: 'Commande finalisée' }));
            return new Response(JSON.stringify(lignes), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          return servi(url, opts);
        };
        try {
          remettre([MAINL, VENDUES, txn(111, 7001, 501, 'Bordereau envoyé')]);
          const k7 = await cron();
          dit(k7.status === 503 && pushes.length === 0 && pagesTxn >= 50, 'K7 cron : transactions pleines jusqu\'au garde-fou (50 000 lignes) ⇒ « pas su » (503), rien demandé — jamais une demi-liste', JSON.stringify([k7, pagesTxn, pushes.length]));
        } finally { global.fetch = servi; }
      }
      // (17 déc., securite-serveur, S2) le RÉSUMÉ des ventes récentes, fabriqué par la fonction de l'écrivain
      // (api/_lib/commandes-leger.js `resumeVente`) : le cron ne relit plus `my_orders` ; résumé incomplet ⇒ la liste.
      {
        const L = await import('file://' + path.join(R, 'api', '_lib', 'commandes-leger.js'));
        const cmds = VENDUES.data.payload.my_orders;
        const recentes = Object.fromEntries(cmds.map((o) => [String(o.transaction_id), L.resumeVente(o)]));
        const AVEC = ligne('harvest_111_orders_sold', { ...VENDUES.data, payload: { my_orders: cmds.map((o) => ({ ...o, price: { amount: '999.0' } })) }, resume: { n: 3, txns: [], recentes, recentesOk: true } });
        const servi = global.fetch; let listes = 0;
        global.fetch = async (url, opts = {}) => { if (/payload->my_orders/.test(decodeURIComponent(String(url)))) listes++; return servi(url, opts); };
        try {
          remettre([MAINL, AVEC, txn(111, 7001, 501, 'Bordereau envoyé'), txn(111, 7002, 502, 'Bordereau envoyé'), txn(111, 7003, 503, '')]);
          const k8 = await cron();
          dit(pushes.length === 1 && pushes[0].title === 'Vendu 80\u00a0€ · N°124' && listes === 0, 'K8 résumé complet ⇒ la même notification, AUCUNE relecture de my_orders', JSON.stringify([k8, pushes.map((p) => p.title), listes]));
          const INCOMPLET = ligne('harvest_111_orders_sold', { ...VENDUES.data, resume: { n: 3, txns: [], recentes: {}, recentesOk: false } });
          remettre([MAINL, INCOMPLET, txn(111, 7001, 501, 'Bordereau envoyé')]); listes = 0;
          await cron();
          dit(pushes.length === 1 && pushes[0].title === 'Vendu 80\u00a0€ · N°124' && listes === 1, 'K9 résumé incomplet ⇒ SA liste relue, même notification', JSON.stringify([pushes.map((p) => p.title), listes]));
        } finally { global.fetch = servi; }
      }
    } finally { global.fetch = fetchAvant; delete process.env.VRM_NOTIF_HORLOGE; }
  });

  // ── V · « Vendu ailleurs » ──────────────────────────────────────────────
  await essaie('V', async () => {
    const carte = { id: '9001', numero: '124', title: 'Nike Air Max' };
    const avantD = { '9000': { choix: 'chez-moi' } }, avantV = ['8000'], avantS = { '124': { meuble: 'm1', i: 3 } };
    const r = V.opsVenduAilleurs({ carte, montant: 45, date: '2026-10-15', decisions: avantD, vendues: avantV, slots: avantS, maintenant: MAINT });
    const d = { vrm_cycle_decisions: avantD, vinted_annonces_vendues: avantV, vrm_slots: avantS };
    const apres = {}; for (const k of Object.keys(d)) apres[k] = G.appliquerOps(d[k], r.ops.filter((o) => o.k === k), 'apres');
    dit(apres.vrm_cycle_decisions['9001'] && apres.vrm_cycle_decisions['9001'].choix === 'vendu-main' && apres.vrm_cycle_decisions['9001'].montant === 45 && apres.vrm_cycle_decisions['9001'].date === '2026-10-15' && apres.vrm_cycle_decisions['9001'].numero === '124',
      'V1 la décision « vendu en main propre » : 45 €, le 15/10, N° gardé', JSON.stringify(apres.vrm_cycle_decisions));
    dit(apres.vinted_annonces_vendues.includes('9001') && !apres.vrm_slots['124'], 'V2 la paire sort du stock (marquée vendue) et sa case est libérée', JSON.stringify([apres.vinted_annonces_vendues, apres.vrm_slots]));
    const defait = {}; for (const k of Object.keys(d)) defait[k] = G.appliquerOps(apres[k], r.ops.filter((o) => o.k === k), 'avant');
    dit(JSON.stringify(defait) === JSON.stringify(d), 'V3 « Annuler » remet l\'état d\'avant, exact', JSON.stringify(defait));
    dit(V.opsVenduAilleurs({ carte, montant: 0, date: '2026-10-15', maintenant: MAINT }) === null && V.opsVenduAilleurs({ carte, montant: 45, date: '2027-01-01', maintenant: MAINT }) === null && V.opsVenduAilleurs({ carte, montant: 45, date: 'hier', maintenant: MAINT }) === null,
      'V4 un prix vide ou une date future ⇒ rien n\'est écrit');

    // Les règles des totaux.
    const RG = await charger('api/_lib/ventes-regle.js', mut);
    const appSrc = lire('src/App.jsx');
    const ctx = vm.createContext({ ventesMainPropre: V.ventesMainPropre, ventesAilleursPour: V.ventesAilleursPour, classifyOrderStatus: RG.classifyOrderStatus, lbcAnnulee: RG.lbcAnnulee, lbcFinalisee: RG.lbcFinalisee,
      commandeEbayEngagee: RG.commandeEbayEngagee, montantRecuEbay: RG.montantRecuEbay, vcVenteAnnulee: () => false, vcArgentVerse: () => false, etapeMotVc: () => '', montantRecuVc: () => ({ eur: null }), dateVenteVc: () => null,
      cleNum: (v) => { const s = String(v == null ? '' : v).trim().toUpperCase(); const m = /^([A-Z]*)0*(\d+)$/.exec(s); return m ? m[1] + m[2] : s; },
      _txnItemConnu: { '900': '9002' }, _txnItemLu: true /* (4 déc.) la table est LUE ici ; non lue : audit-ailleurs-table-lue */, CYCLE_DECISIONS: 'vrm_cycle_decisions', __dec: {}, Set, Object, Number, Date, isFinite, Math, String, Array });
    ctx.lireObjet = () => ctx.__dec;
    let txt = declaration(appSrc, 'ficheUniqueDuNumero') + '\n' + declaration(appSrc, 'ventesAutresBenefice') + '\n' + declaration(appSrc, 'ventesAilleursDe');
    if (mut && mut[0] === 'api/_lib/ventes-regle.js') txt = txt.replace("    out.push({ plateforme: 'Ailleurs'", '    if (0) out.push({ plateforme: \'Ailleurs\'');
    vm.runInContext(txt + '\nthis.VAB = ventesAutresBenefice; this.VAD = ventesAilleursDe;', ctx);
    ctx.__dec = {
      '9001': { choix: 'vendu-main', numero: '124', montant: 45, date: '2026-10-15', at: '2026-11-11T10:00:00Z' },
      '9002': { choix: 'vendu-main', numero: '125', montant: 60, date: '2026-10-20', at: '2026-11-11T10:00:00Z' },   // vendue AUSSI sur Vinted (tx 900)
      '9003': { choix: 'separe', numero: '126' },
    };
    const vinted = [{ transaction_id: 900, status: 'Commande finalisée', price: { amount: '70.0' }, date: '2026-10-19T10:00:00Z', _acc: { vinted_user_id: '111' } }];
    const main = ctx.VAD(vinted);
    dit(main.length === 1 && main[0].id === '9001', 'V5 la vente en main propre d\'une paire VENDUE AUSSI sur Vinted (même annonce, par transaction) n\'est pas comptée', JSON.stringify(main));
    const decl = RG.ventesDeclarables({ vinted, versements: { '900': '2026-10-22T10:00:00Z' }, declare: {}, main });
    const oct = decl.lignes.filter((l) => l.ym === '2026-10');
    const somme = oct.reduce((t, l) => t + l.eur, 0);
    dit(oct.length === 2 && somme === 115 && oct.filter((l) => l.plateforme === 'Ailleurs').length === 1, 'V6 CA d\'octobre (URSSAF) = 70 € Vinted + 45 € main propre, chacune UNE fois', JSON.stringify(oct.map((l) => [l.id, l.ym, l.eur])));
    const declD = RG.ventesDeclarables({ vinted, versements: { '900': '2026-10-22T10:00:00Z' }, declare: {}, main: [...main, ...main] });
    dit(declD.lignes.filter((l) => l.plateforme === 'Ailleurs').length === 1, 'V7 la même vente passée deux fois ⇒ comptée une fois (identité main:<annonce>)');
    const vf = RG.ventesFaites({ vinted, main });
    dit(vf.lignes.length === 2 && vf.lignes.some((l) => l.plateforme === 'Ailleurs' && new Date(l.ts).getDate() === 15 && new Date(l.ts).getMonth() === 9), 'V8 « vendu » : la vente en main propre au jour SAISI (15 oct.)', JSON.stringify(vf.lignes));
    const ben = ctx.VAB({ lbc: [], ebay: [], vestiaire: [], numeros: { '9001': { numero: '124', buyPrice: '20' } }, achat: (f) => Number(f.buyPrice), numLbc: () => null, numEbayLigne: () => null, main });
    dit(ben.length === 1 && ben[0].eur === 45 && ben[0].achat === 20 && ben[0].plateforme === 'Ailleurs', 'V9 bénéfice : 45 € vendu, 20 € d\'achat (son N°)', JSON.stringify(ben));
  });

  // ── B · les bilans serveur (semaine, mois : `calculerBilan`) ──
  await essaie('B', async () => {
    const BS = await charger('api/_lib/bilan-semaine.js', mut);
    const debut = Date.parse('2026-10-12T00:00:00Z'), fin = Date.parse('2026-10-19T00:00:00Z');
    const base = { debut, fin, maintenant: Date.parse('2026-10-20T08:00:00Z'), seuilCapture: debut, comptes: [{ uid: '111', login: 'compte_a' }],
      commandes: { '111': { cap: '2026-10-19T06:00:00Z', orders: [{ transaction_id: 900, status: 'Commande finalisée', price: { amount: '70.0' }, date: '2026-10-14T10:00:00Z' }] } },
      masquesTx: new Set(), masquesComptes: new Set(), panneau: {}, lbc: [], ebay: [], versements: { '900': '2026-10-16T10:00:00Z' }, regle: null,
      decisions: { '9001': { choix: 'vendu-main', numero: '124', montant: 45, date: '2026-10-15' }, '9002': { choix: 'vendu-main', numero: '125', montant: 60, date: '2026-10-15' } },
      txItem: { '900': '9002' } };
    const b = BS.calculerBilan(base);
    dit(b.vendu.n === 2 && b.vendu.eur === 115, 'B1 bilan : vendu = 70 € Vinted + 45 € main propre ; la main propre de la paire vendue sur Vinted n\'entre pas', JSON.stringify(b.vendu));
    dit(b.recu.eur === 115, 'B2 bilan : reçu = 115 € (main propre payée le jour même)', JSON.stringify(b.recu));
    const sans = BS.calculerBilan({ ...base, decisions: null });
    dit(sans.vendu.eur === 70, 'B3 décisions illisibles ⇒ seulement ce qui est lu (jamais deviné)', JSON.stringify(sans.vendu));
    // (28 déc.) La projection des transactions porte aussi l'intitulé et l'heure de lecture (`ventesEtatRelu`) : item_id n'y est plus le
    // dernier champ ; la règle reste « tx → annonce lu en scalaires sur la table des transactions ».
    // (17 déc., train #2226) MAIN_BILAN se termine désormais par CLE_ANNULEES_LUI (annulées par toi) : la clé des décisions y reste.
    const src = lire('api/ship-reminders.js');
    dit(/const MAIN_BILAN = \[[^\]]*'vrm_cycle_decisions'[^\]]*\]/.test(src) && /harvest_%25_txn_%25&select=tx:meta->>id,[^'`]*\bit:meta->>item_id\b/.test(src) && /demandesPrixAchat\(\)/.test(src), 'B4 le cron lit les décisions et la table transaction → annonce, et demande les prix (filet)');
  });

  // ── R · la voix ──────────────────────────────────────────────────────────
  await essaie('R', async () => {
    const m = RV.ventesDuMois('vendues en octobre', MAINT);
    dit(m && m.ym === '2026-10' && m.from.getDate() === 1 && m.to.getDate() === 31 && m.label === 'Octobre 2026', 'R1 « vendues en octobre » ⇒ octobre 2026, du 1er au 31', JSON.stringify(m));
    const d = RV.ventesDuMois('mes ventes de décembre', MAINT);
    dit(d && d.ym === '2025-12', 'R2 « mes ventes de décembre » dit en novembre ⇒ décembre PASSÉ', JSON.stringify(d));
    dit(RV.ventesDuMois('air max octobre', MAINT) === null && RV.ventesDuMois('Nike taille 42', MAINT) === null, 'R3 un mois sans « vendu/ventes » reste du texte libre');
    const q = (t) => RV.requeteDeLaVoix(t);
    dit(q('numéro 124').requete === '124' && q('numéro 124').numero && q('N 124').requete === '124' && q('Nike taille quarante-deux').requete === 'Nike taille 42',
      'R4 « numéro 124 », « N 124 », « Nike taille 42 » : la recherche d\'avant, inchangée');
  });

  // ── C · le branchement dans l'app ────────────────────────────────────────
  await essaie('C', async () => {
    const app = lire('src/App.jsx'), compta = lire('src/ecrans/Compta.jsx'), push = lire('api/push.js');
    const n = (app.match(/main: ventesAilleursDe\(/g) || []).length + (compta.match(/main: ventesAilleursDe\(/g) || []).length;
    dit(n >= 9, 'C1 chaque calcul de CA, de vendu et de bénéfice reçoit les ventes « vendu ailleurs » (une règle)', String(n));
    dit(/action === 'prixachat'/.test(push) && /notifierPrixAchat\(body\)/.test(push), 'C2 /api/push porte l\'action `prixachat`');
    dit(/<VenduAilleurs/.test(app) && /blocVenduAilleurs\(p, rn, etat\)/.test(app), 'C3 la fiche de la paire porte « Vendu ailleurs »');
    // (19 nov., décision de Julien : « pratique, pas chiant » — l'app ne harcèle plus) La carte « N ventes sans prix d'achat » est retirée de Ma journée (l'entrée unique « à compléter ») ; la feuille reste pour la notification.
    dit(!/id: 'prix-achat-vente'/.test(app) && /<PrixAchatCoque/.test(app) && /jobs\.push\(\{ id: 'completer', n: nC,/.test(app), 'C4 la coque porte la feuille (notification) ; Ma journée : l’entrée unique « à compléter » (19 nov.)');
    dit(/ventesDuMois\(t\)/.test(app) && /ventesDuMois\(qBrut\)/.test(app), 'C5 la voix ET la frappe comprennent « vendues en octobre »');
    const fns = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js')).length;
    dit(fns <= 12, 'C6 12 fonctions api/ au plus', String(fns));
  });
  return ko;
}

(async () => {
  { const i = process.argv.indexOf('--mutation'); if (i > 0) { const k = await audit(MUTATIONS[process.argv[i + 1]], true); console.log(k ? 'ROUGE' : 'vert'); process.exit(0); } }
  if (process.argv.includes('--prouve')) {
    let rate = 0;
    if (await audit(null, false)) { console.log('❌ l’audit n’est pas vert sur le code actuel'); process.exit(1); }
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      let k; try { k = await audit(m, false); } catch (e) { k = 1; }
      console.log((k ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${k ? 'ROUGE' : 'encore vert'}`);
      if (!k) rate++;
    }
    console.log(rate ? `\n${rate} mutation(s) passent inaperçues` : `\nles ${Object.keys(MUTATIONS).length} mutations sont toutes vues`);
    process.exit(rate ? 1 : 0);
  }
  const ko = await audit(null, true);
  console.log(ko ? `\n${ko} contrôle(s) en échec` : '\nSaisie rapide : tout est vert.');
  process.exit(ko ? 1 : 0);
})();
