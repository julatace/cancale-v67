#!/usr/bin/env node
// ── audit-mails-bilan-masse — LES BILANS PAR E-MAIL ET PAR NOTIFICATION, ET L'ENVOI EN MASSE (7 déc.) ────────────────
// Les défauts CONFIRMÉS de la revue des e-mails (familles bilan-mois, notif-dimanche, desinscription-reglages,
// envoi-masse). Chaque contrôle EXÉCUTE le code serveur (§4.10 : `npm run build` ne compile pas `api/`), sur des
// données INVENTÉES à la forme réelle (`lireDonneesBilan`, lignes `app_data`, PostgREST) :
//   M  le bilan du mois (`bilanMoisVendeur`) : compte sans rien de relié ⇒ rien ; client parti (accès coupé) ⇒ rien ;
//      lecture d'avant la fin du mois ⇒ réessai jusqu'au 7 ; « ce n'est pas un minimum » seulement si des prix manquent ;
//      la ligne URSSAF reste en rattrapage (4 au 7) ; la raison du bénéfice dans les 5 langues ; deux passages qui se
//      chevauchent ⇒ un seul e-mail ;
//   S  « Ta semaine » par e-mail (`semaineVendeur`) : accès coupé ⇒ rien ; deux passages ⇒ un seul e-mail ;
//   W  le branchement dans le cron (api/ship-reminders.js) : la porte d'accès et la réservation comparer-et-échanger ;
//   N  la notification du dimanche (`bilanDeLaSemaine`, le vrai cron, faux Web Push) : un vendeur Leboncoin seul la reçoit ;
//      la ligne des colis à envoyer reste dans le corps RENDU (≤ 90) ; la langue du compte ; appareils illisibles ⇒ le
//      mémo est rendu et le lundi rattrape ;
//   R  « colis à retirer » des e-mails : la photo de l'app RELUE comme le widget (un colis retiré depuis sort du compte) ;
//      une photo non relue de plus de 24 h ⇒ « au moins », jamais sûre.
//   node scripts/audit-mails-bilan-masse.cjs            → le contrôle
//   node scripts/audit-mails-bilan-masse.cjs --prouve   → ROUGE sur origin/main d'avant le lot (git archive), puis chaque
//                                                          mutation doit rougir
// Données INVENTÉES (dépôt public) — jamais en production.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execSync } = require('child_process');
const { pathToFileURL } = require('url');
const ICI = path.join(__dirname, '..');
const R = process.env.AUDIT_RACINE || ICI;
const DEPART = process.env.AUDIT_DEPART || '21baf23ce';   // origin/main au 14 déc. (avant : d1d6cff2b, le départ du lot le 7 déc.)

const MUTATIONS = {
  'garde vide morte': ['api/_lib/bilan-mois.js', "  if (aucuneSourceDeVente(d)) return 'aucun compte lié';", "  if (false) return 'aucun compte lié';"],
  'mois sans accès': ['api/_lib/bilan-mois.js', "  if (ac === false) return 'abonnement';\n", ''],
  'semaine sans accès': ['api/_lib/bilan-semaine-mail.js', "  if (ac === false) return 'abonnement';\n", ''],
  'partiel le 1er': ['api/_lib/bilan-mois.js', '  if (mois.jour < JOUR_MAX && lectureAvantLaFin(b, mois))', '  if (false)'],
  'urssaf au jour': ['api/_lib/bilan-mois.js', "today: dateParis(maintenant).slice(0, 8) + '01'", 'today: dateParis(maintenant)'],
  'raison muette': ['api/_lib/bilan-mois.js', ", code: 'raisonJamais' };", ' };'],
  'note toujours': ['api/_lib/bilan-mois.js', "be.etat === 'partiel' && Number.isInteger(be.n) && Number.isInteger(be.nCout) && be.nCout < be.n)", "be.etat === 'partiel')"],
  'réservation simple': ['api/_lib/bilan-mois.js', '  const res = reserver ? await reserver(mois.ym, enCours)', '  const res = false ? null'],
  'cron sans accès': ['api/ship-reminders.js', "    reserver: (ym, entree) => reserverMoisOuSemaine(ID_ENVOIS_BILAN_MOIS, 'mois', ym, entree),\n    // (7 déc.) « Qui ne paie plus ne reçoit plus rien » (4 oct.) : la porte de `sendPushToAll`, avant toute lecture.\n    acces: () => accesVendeur(owner),", "    reserver: (ym, entree) => reserverMoisOuSemaine(ID_ENVOIS_BILAN_MOIS, 'mois', ym, entree),"],
  'notif Vinted seul': ['api/ship-reminders.js', "  if (aucuneSourceDeVente(d)) return 'aucun compte lié';\n  const b = calculerBilan({", "  if (Array.isArray(d.comptes) && !d.comptes.length) return 'aucun compte Vinted lié';\n  const b = calculerBilan({"],
  'notif sans rédaction': ['api/ship-reminders.js', ", redaction: redactionSemaine(b, sem) });", " });"],
  'notif colis en dernier': ['api/_lib/argent-notif.js', "  const corps = assembler(parts, max);\n  if (!corps) return null;\n  return { title: s.titre(a, b)", "  const corps = assembler([...parts.slice(1), parts[0]], max);\n  if (!corps) return null;\n  return { title: s.titre(a, b)"],
  'mémo jamais rendu': ['api/ship-reminders.js', "  if (envoi && envoi.erreur === 'base-injoignable') {", "  if (false) {"],
  'retrait sans relecture': ['api/_lib/bilan-mois.js', "  const r = retirerPublie(main.vrm_colis_retirer, maintenant, dateParis(maintenant), sorti, leve);", "  const r = retirerPublie(main.vrm_colis_retirer, maintenant, dateParis(maintenant));"],
  'retrait toujours sûr': ['api/_lib/bilan-mois.js', "  return { etat: partiel ? 'partiel' : 'su', n: r.n,", "  return { etat: 'su', n: r.n,"],
  'essai sans relecture': ['api/ship-reminders.js', "        sem: { lundi, dimanche, debut, fin }, maintenant: Date.now(), relecture });", "        sem: { lundi, dimanche, debut, fin }, maintenant: Date.now() });"],
  'part par appel': ['api/ship-reminders.js', "  return prendrePartBilan({ modifier: modifierNeutre, maintenant, autres });", "  return { jour: null, part: partBilan({ dejaEnvoyes: autres }) };"],
  'part jamais rendue': ['api/_lib/bilan-mois.js', "  if (!k || !jour) return true;\n  try {", "  if (true) return true;\n  try {"],
  'partis sans temps': ['api/_lib/clients-partis.js', "    if (horloge() >= jusqua) { ign('temps du passage'); continue; }", ""],
  'partis ordre fixe': ['api/_lib/clients-partis.js', "  const ordre = ordreDuJour([...parOwner.keys()], 'partis|' + jourPassage).flatMap((o) => parOwner.get(o) || []);", "  const ordre = finis;"],
  'cycle ordre fixe': ['api/_lib/cycle-mails.js', "  for (const a of ordreCycle(lignes, maintenant)) {", "  for (const a of lignes) {"],
  'cycle sans priorité': ['api/_lib/cycle-mails.js', "  return [...tri(tous.filter(echeance)), ...tri(tous.filter((a) => !echeance(a)))];", "  return tri(tous);"],
  'cron sans CAS': ['api/ship-reminders.js', "  return r.reserve ? true : r.raison === 'deja' ? false : null;", "  return (await ecrireDedup(id, { [champ]: { [cle]: entree } })) ? true : null;"],
};

if (process.argv.includes('--prouve')) {
  let bon = true;
  // 1. Sur le code d'avant le lot : rouge.
  const t0 = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-bilan-masse-avant-'));
  execSync(`git -C "${ICI}" archive ${DEPART} api src package.json | tar -x -C "${t0}"`);
  fs.symlinkSync(fs.realpathSync(path.join(ICI, 'node_modules')), path.join(t0, 'node_modules'));
  const r0 = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t0 }, encoding: 'utf8', timeout: 300000 });
  const rouges0 = (String(r0.stdout || '').match(/^❌.*$/gm) || []);
  console.log(`${r0.status && rouges0.length ? '✅' : '❌'} sur le code d'avant (${DEPART}) : ${rouges0.length} rouge(s)`);
  for (const l of rouges0.slice(0, 40)) console.log('     ' + l.slice(0, 170));
  if (!(r0.status && rouges0.length)) bon = false;
  fs.rmSync(t0, { recursive: true, force: true });
  // 2. Chaque mutation : rouge.
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-bilan-masse-'));
    for (const x of ['api', 'src', 'package.json']) fs.cpSync(path.join(ICI, x), path.join(t, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(ICI, 'node_modules')), path.join(t, 'node_modules'));
    const s = fs.readFileSync(path.join(t, f), 'utf8');
    if (s.split(de).length !== 2) { console.log(`❌ mutation ${nom} : ancre ${s.includes(de) ? 'pas unique' : 'introuvable'} dans ${f}`); bon = false; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), s.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
    const rouges = (String(r.stdout || '').match(/^❌.*$/gm) || []);
    const tombe = r.status !== 0 && rouges.length > 0;
    if (!tombe) bon = false;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? rouges.length + ' rouge(s) — ' + rouges[0].slice(2, 140) : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(bon ? '\n✅ prouvé' : '\n❌ preuve incomplète');
  process.exit(bon ? 0 : 1);
}

let ko = 0, okN = 0;
const dit = (c, m, d) => { if (c) okN++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const importer = (p) => import(pathToFileURL(path.join(R, p)).href + '?v=' + Math.random());

// ── L'environnement des routes ──
process.env.SUPABASE_URL = 'https://base-de-banc.invalid';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.CRON_SECRET = 'cle-banc-cron';
delete process.env.RELANCES_SMTP_HOTE;
// Un faux Web Push : on capture ce qui partirait, rien ne part (la manière de scripts/bancs/bilan-semaine.cjs).
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
const webpush = require(path.join(R, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

// ── UNE FAUSSE BASE POSTGREST À ÉTAT (projections, filtres, upsert, INSERT 409, PATCH conditionnel) ──
const base = new Map();                       // `${owner}|${id}` → data
const acces = new Map();                      // owner → true | false (vrm_acces_pour)
const langues = new Map();                    // owner → langue (user_metadata)
const comptesVinted = new Map();              // owner → [{ vinted_user_id, login }]
let panne = null;                             // (url, opts) => Response | undefined
const abos = [];                              // la table `abonnements` (défaut 67)
const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
const chemin = (obj, ch) => { let v = obj; for (const seg of ch.split(/->>|->/)) v = v == null ? undefined : v[seg]; return v; };
const metaDe = (d) => { const m = {}; if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) { if (v == null || typeof v === 'object') continue; const s = String(v); if (s.length <= 600) m[k] = s; } return m; };
const valeur = (l, k) => {
  if (k === 'id') return l.id; if (k === 'owner') return l.owner;
  if (k.startsWith('meta->>')) return metaDe(l.data)[k.slice(7)];
  if (k.startsWith('data->>') || k.startsWith('data->')) { const v = chemin(l.data, k.replace(/^data(->>|->)/, '')); return v == null ? undefined : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }
  return undefined;
};
const teste = (x, op) => {
  const i = op.indexOf('.'); const o = op.slice(0, i), v = op.slice(i + 1);
  if (o === 'eq') return x === v;
  if (o === 'neq') return x !== v;
  if (o === 'gte') return x != null && String(x) >= v;
  if (o === 'lte') return x != null && String(x) <= v;
  if (o === 'lt') return x != null && String(x) < v;
  if (o === 'like' || o === 'ilike') { const re = require(path.join(__dirname, '_like.cjs')).likeRegex(v, o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  if (o === 'not') return !teste(x, v);
  return true;
};
const lignes = () => [...base.entries()].map(([cle, d]) => { const i = cle.indexOf('|'); return { owner: cle.slice(0, i), id: cle.slice(i + 1), data: d }; });
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) {
    if (['select', 'on_conflict', 'limit', 'order', 'offset', 'or'].includes(k)) continue;
    conds.push((l) => teste(valeur(l, k), v));
  }
  return lignes().filter((l) => conds.every((c) => c(l)));
};
const projeter = (l, sel) => {
  if (!sel || sel === '*') return { owner: l.owner, id: l.id, data: l.data };
  const o = {};
  for (const part of sel.split(',')) {
    const [alias, ch] = part.includes(':') ? part.split(/:(.+)/) : [part.split(/->>|->/).pop(), part];
    if (ch === 'id' || ch === 'owner') { o[alias] = l[ch]; continue; }
    if (ch === 'data') { o[alias] = l.data; continue; }
    if (ch.startsWith('meta->>')) { const v = metaDe(l.data)[ch.slice(7)]; o[alias] = v == null ? null : v; continue; }
    const v = chemin(l.data, ch.replace(/^data(->>|->)/, ''));
    o[alias] = v === undefined ? null : (/->>[^>]*$/.test(ch) && v != null && typeof v !== 'object' ? String(v) : v);
  }
  return o;
};
const copie = (x) => JSON.parse(JSON.stringify(x));
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  if (panne) { const p = panne(String(url), opts); if (p) return p; }
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') { let o = ''; try { o = JSON.parse(opts.body).u; } catch (_) {} return rep(acces.has(o) ? acces.get(o) : true); }
  if (u.pathname.startsWith('/rest/v1/rpc/')) return rep(null);
  const mu = /^\/auth\/v1\/admin\/users\/(.+)$/.exec(u.pathname);
  if (mu) { const id = decodeURIComponent(mu[1]); return rep({ id, email: 'vendeur@exemple.invalid', email_confirmed_at: '2026-01-01T00:00:00Z', created_at: '2026-01-01T00:00:00Z', user_metadata: { langue: langues.get(id) || 'fr' } }); }
  if (u.pathname === '/rest/v1/vinted_accounts') { const o = (u.searchParams.get('owner') || '').replace(/^eq\./, ''); return rep(comptesVinted.get(o) || []); }
  if (u.pathname === '/rest/v1/abonnements') {
    const apres = (u.searchParams.get('owner') || '').replace(/^gt\./, '');
    const st = (u.searchParams.get('statut') || '').replace(/^in\.\(|\)$/g, '').split(',').filter(Boolean);
    const out = abos.filter((a) => (!apres || a.owner > apres) && (!st.length || st.includes(a.statut))).sort((a, b) => (a.owner < b.owner ? -1 : 1));
    return rep(out.slice(0, Number(u.searchParams.get('limit')) || 1000));
  }
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
  if (m === 'POST') {
    let corps = []; try { corps = JSON.parse(String(opts.body || '[]')); } catch (_) {}
    const rows = Array.isArray(corps) ? corps : [corps];
    const fusion = /merge-duplicates/.test(prefer);
    if (!fusion) for (const row of rows) if (row && base.has(`${row.owner}|${row.id}`)) return rep({ code: '23505' }, 409);
    for (const row of rows) if (row && row.id) base.set(`${row.owner}|${row.id}`, copie(row.data));
    return /return=representation/.test(prefer) ? rep(rows.map((r) => ({ id: r.id })), 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    let corps = {}; try { corps = JSON.parse(String(opts.body || '{}')); } catch (_) {}
    const touchees = filtrer(u);
    for (const l of touchees) base.set(`${l.owner}|${l.id}`, copie(corps.data));
    return rep(touchees.map((l) => ({ id: l.id })));
  }
  if (m !== 'GET') return new Response('', { status: 204 });
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);
  return rep(filtrer(u).map((l) => projeter(l, sel)));
};

// ── LES DONNÉES DU BILAN, À LA FORME DE `lireDonneesBilan` (api/ship-reminders.js) ──
const H = 3600000, J = 24 * H;
const iso = (ms) => new Date(ms).toISOString();
const commande = (tx, ts, eur = 60) => ({ transaction_id: Number(tx), title: 'Paire inventée', status: 'Commande finalisée', transaction_user_status: 'completed', date: iso(ts), price: { amount: String(eur), currency_code: 'EUR' } });
const donnees = (o = {}) => ({
  comptes: o.comptes || [], commandes: o.commandes || {},
  masquesTx: new Set(), masquesComptes: new Set(), roles: {}, exclusAutres: {}, panneau: {}, regle: null,
  lbc: o.lbc || [], lbcVentes: {}, ebay: o.ebay || [], vestiaire: o.vestiaire || [], importees: o.importees || [],
  versements: o.versements || {}, decisions: {}, txItem: {}, mailsVentes: [], main: {},
});
// Un passage du bilan du mois avec ses fausses entrées. `memo` partagé (deux passages simultanés).
const passageMois = (M, o = {}) => {
  const j = o.j || { lectures: 0, envois: [], memo: null };
  const p = {
    owner: '0b6f2f4e-1111-4222-8333-444455556666', maintenant: o.maintenant,
    lireChoix: async () => null, lireEnvois: async () => (j.memo ? copie(j.memo) : null),
    // L'écriture simple d'avant : on lit, on attend un tour, on écrit (deux passages se croisent).
    ecrireEnvois: async (data) => { await new Promise((r) => setTimeout(r, 5)); j.memo = copie(data); return true; },
    // La réservation par comparer-et-échanger : la décision et l'écriture d'un bloc.
    reserver: async (cle, entree) => { const x = j.memo && j.memo.mois && j.memo.mois[cle]; if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return false; j.memo = { ...(j.memo || {}), mois: { ...((j.memo && j.memo.mois) || {}), [cle]: entree } }; return true; },
    lireDonnees: async () => { j.lectures++; return o.d || donnees(); },
    lirePub: async () => (o.pub === undefined ? null : o.pub), lireMain: async () => (o.main === undefined ? null : o.main),
    adresse: async () => ({ etat: 'ok', email: 'vendeur@exemple.invalid', langue: o.langue || 'fr' }),
    envoyer: async (m) => { j.envois.push(m); return { issue: 'envoye' }; },
    acces: async () => (o.acces === undefined ? true : o.acces),
    compteur: o.compteur || { reste: 10 }, config: { pret: true }, service: 'cle-de-service-inventee',
  };
  return { j, p };
};

(async () => {
  const BS = await importer('api/_lib/bilan-semaine.js');
  const M = await importer('api/_lib/bilan-mois.js');
  const SM = await importer('api/_lib/bilan-semaine-mail.js');

  // ══ M — LE BILAN DU MOIS ════════════════════════════════════════════════════════════════════════════════════
  const PREMIER_DEC = Date.parse('2026-12-01T06:00:00+01:00');     // le cron du 1er, 6 h à Paris
  const mois = M.moisPasse(PREMIER_DEC);
  const UNE_VENTE = (cap) => donnees({ comptes: [{ uid: 'A', login: 'compte_invente' }], commandes: { A: { orders: [commande(9001, mois.debut + 10 * J, 80)], cap: iso(cap) } }, versements: { 9001: iso(mois.debut + 14 * J) } });

  await essaie('M1 compte vide', async () => {
    const { j, p } = passageMois(M, { maintenant: PREMIER_DEC, d: donnees() });
    const r = await M.bilanMoisVendeur(p);
    dit(j.envois.length === 0 && r === 'aucun compte lié', 'M1 [0/62] inscrit sans rien de relié (comptes [], Leboncoin, eBay, Vestiaire vides) ⇒ AUCUN e-mail « 0 vente », « aucun compte lié »', r);
    const lbc = donnees({ lbc: [{ txId: 'L1', isSeller: true, price: 4500, dateVente: iso(mois.debut + 3 * J), stepStatus: 'done', at: iso(mois.debut + 3 * J + H) }] });
    const { j: j2, p: p2 } = passageMois(M, { maintenant: PREMIER_DEC + 6 * J, d: lbc });
    const r2 = await M.bilanMoisVendeur(p2);
    dit(j2.envois.length === 1, 'M1 … un vendeur Leboncoin seul (une vente) reçoit SON bilan', r2);
  });

  await essaie('M2 client parti', async () => {
    const { j, p } = passageMois(M, { maintenant: PREMIER_DEC + 6 * J, d: UNE_VENTE(PREMIER_DEC), acces: false });
    const r = await M.bilanMoisVendeur(p);
    dit(j.envois.length === 0 && j.lectures === 0 && r === 'abonnement', 'M2 [0/63] accès coupé (client parti, sans abonnement) ⇒ aucun e-mail, aucune lecture', `${JSON.stringify(r)} · ${j.lectures} lecture(s)`);
    const { j: j2, p: p2 } = passageMois(M, { maintenant: PREMIER_DEC + 6 * J, d: UNE_VENTE(PREMIER_DEC), acces: null });
    await M.bilanMoisVendeur(p2);
    dit(j2.envois.length === 1, 'M2 … accès « pas su » ne coupe pas (la porte de `sendPushToAll`)', j2.envois.length);
  });

  await essaie('M3 lecture d’avant minuit', async () => {
    const veille = mois.fin - 1 * H;                                // lu le 30 nov. à 23 h (Paris)
    const { j, p } = passageMois(M, { maintenant: PREMIER_DEC, d: UNE_VENTE(veille) });
    const r = await M.bilanMoisVendeur(p);
    dit(j.envois.length === 0 && typeof r === 'string' && /réessai/.test(r), 'M3 [1] le 1er, compte lu la veille à 23 h ⇒ pas d’e-mail « au moins » : réessai le lendemain', r);
    const { j: j2, p: p2 } = passageMois(M, { maintenant: PREMIER_DEC + 6 * J, d: UNE_VENTE(veille) });
    const r2 = await M.bilanMoisVendeur(p2);
    dit(j2.envois.length === 1 && r2 && r2.vendu === 'partiel', 'M3 … le 7 (dernier jour), toujours pas relu ⇒ le partiel part, nommé', JSON.stringify(r2));
    const { j: j3, p: p3 } = passageMois(M, { maintenant: PREMIER_DEC, d: UNE_VENTE(mois.fin + 30 * 60000) });
    const r3 = await M.bilanMoisVendeur(p3);
    dit(j3.envois.length === 1 && r3.vendu === 'su' && /80/.test(j3.envois[0].sujet), 'M3 … relu après minuit ⇒ le 1er, complet, le montant dans le sujet', JSON.stringify(r3) + ' ' + (j3.envois[0] && j3.envois[0].sujet));
    const vieux = UNE_VENTE(mois.debut - 40 * J);                   // compte délaissé (lu en octobre) : ne retarde rien
    const { j: j4, p: p4 } = passageMois(M, { maintenant: PREMIER_DEC, d: vieux });
    await M.bilanMoisVendeur(p4);
    dit(j4.envois.length === 1, 'M3 … un compte délaissé (pas lu du mois) ne retient pas le bilan', j4.envois.length);
  });

  await essaie('M4 note du bénéfice', async () => {
    // Tous les prix d'achat connus, publié le 30 nov. (avant la fin) : partiel par « calculé le », aucun prix ne manque.
    const b = { mois: mois.ym, libelle: mois.libelle, vendu: { etat: 'su', n: 2, eur: 200, manque: [] }, recu: { etat: 'su', eur: 200, manque: [] },
      benefice: { etat: 'partiel', brut: 90, n: 2, nCout: 2, manque: ['calculé le 30 novembre'], calculeLe: mois.fin - 3 * H }, meilleure: null, temps: null, colis: null, urssaf: null };
    const t = M.texteBilanMois(b, { lien: 'https://vrm.center/x' });
    dit(!/pas un minimum/.test(t.texte), 'M4 [1] tous les prix d’achat connus ⇒ jamais « ce n’est pas un minimum »', t.texte.split('\n').filter((l) => /minimum/.test(l)).join(' | '));
    const t2 = M.texteBilanMois({ ...b, benefice: { ...b.benefice, nCout: 1, manque: ['1 prix d’achat manque'] } }, { lien: 'https://vrm.center/x' });
    dit(/pas un minimum/.test(t2.texte), 'M4 … un prix manque ⇒ la note reste', '');
  });

  await essaie('M5 URSSAF en rattrapage', async () => {
    const main = { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vrm_urssaf_declare: {}, vinted_urssaf_taux: 12.4,
      vinted_urssaf_mois: { at: Date.parse('2027-01-01T05:00:00Z'), mois: [{ ym: '2026-12', ca: 2000, n: 10 }] } };
    const u1 = M.urssafDuResume(main, Date.parse('2027-01-01T06:00:00+01:00'));
    const u4 = M.urssafDuResume(main, Date.parse('2027-01-04T06:00:00+01:00'));
    dit(u1 && u1.etat === 'su' && u4 && u4.etat === u1.etat && u4.eur === u1.eur && u4.label === u1.label, 'M5 [2] bilan parti le 4 (rattrapage) ⇒ la MÊME ligne URSSAF que le 1er (jamais disparue sans un mot)', JSON.stringify({ u1, u4 }));
    const declare = { ...main, vrm_urssaf_declare: { '2026-12': { ids: ['x'] } } };
    const ud = M.urssafDuResume(declare, Date.parse('2027-01-05T06:00:00+01:00'));
    dit(ud && ud.etat === 'declare', 'M5 … la période notée « déclarée » le dit, le 5 aussi', JSON.stringify(ud));
  });

  await essaie('M6 raison traduite', async () => {
    const be = M.beneficeDuMois(null, mois);
    const b = { mois: mois.ym, libelle: mois.libelle, vendu: { etat: 'su', n: 1, eur: 80, manque: [] }, recu: { etat: 'su', eur: 80, manque: [] }, benefice: be, meilleure: null, temps: null, colis: null, urssaf: null };
    const mots = { de: 'Verkäufe', en: 'Sales', es: 'Ventas', it: 'Vendite', fr: 'Ventes' };
    for (const [l, mot] of Object.entries(mots)) {
      const t = M.texteBilanMois(b, { lien: 'https://vrm.center/x', langue: l });
      const ligneBe = t.texte.split('\n').find((x) => /—/.test(x) && !/^\s*$/.test(x)) || '';
      dit(new RegExp(mot).test(ligneBe), `M6 [3] « ${l} » : bénéfice jamais publié ⇒ « — » AVEC le geste (ouvrir ${mot})`, ligneBe);
    }
  });

  await essaie('M7 deux passages', async () => {
    const j = { lectures: 0, envois: [], memo: null };
    const a = passageMois(M, { maintenant: PREMIER_DEC + 6 * J, d: UNE_VENTE(PREMIER_DEC), j });
    const b = passageMois(M, { maintenant: PREMIER_DEC + 6 * J, d: UNE_VENTE(PREMIER_DEC), j });
    const rs = await Promise.all([M.bilanMoisVendeur(a.p), M.bilanMoisVendeur(b.p)]);
    dit(j.envois.length === 1, 'M7 [69] deux passages qui se chevauchent (même vendeur, même mois) ⇒ UN seul e-mail', JSON.stringify(rs));
  });

  // ══ S — « TA SEMAINE » PAR E-MAIL ════════════════════════════════════════════════════════════════════════════
  const LUNDI = Date.parse('2026-12-07T06:00:00+01:00');
  const sem = BS.semainePassee(LUNDI);
  const passageSem = (o = {}) => {
    const j = o.j || { envois: [], memo: null, lectures: 0 };
    const d = donnees({ comptes: [{ uid: 'A', login: 'compte_invente' }], commandes: { A: { orders: [commande(9101, sem.debut + 2 * J, 70)], cap: iso(LUNDI - H) } }, versements: { 9101: iso(sem.debut + 3 * J) } });
    return { j, p: {
      owner: '0b6f2f4e-1111-4222-8333-444455556666', maintenant: LUNDI,
      lireChoix: async () => null, lireEnvois: async () => (j.memo ? copie(j.memo) : null),
      ecrireEnvois: async (data) => { await new Promise((r) => setTimeout(r, 5)); j.memo = copie(data); return true; },
      reserver: async (cle, entree) => { const x = j.memo && j.memo.semaines && j.memo.semaines[cle]; if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return false; j.memo = { ...(j.memo || {}), semaines: { ...((j.memo && j.memo.semaines) || {}), [cle]: entree } }; return true; },
      lireDonnees: async () => { j.lectures++; return d; }, lirePub: async () => null, lireMain: async () => null, colis: async () => ({ n: 1, auMoins: false }),
      adresse: async () => ({ etat: 'ok', email: 'vendeur@exemple.invalid', langue: 'fr' }),
      envoyer: async (m) => { j.envois.push(m); return { issue: 'envoye' }; },
      acces: async () => (o.acces === undefined ? true : o.acces),
      compteur: { reste: 10 }, config: { pret: true }, service: 'cle-de-service-inventee',
    } };
  };
  await essaie('S1 client parti', async () => {
    const { j, p } = passageSem({ acces: false });
    const r = await SM.semaineVendeur(p);
    dit(j.envois.length === 0 && j.lectures === 0 && r === 'abonnement', 'S1 [63] « Ta semaine » : accès coupé ⇒ aucun e-mail, aucune lecture', `${JSON.stringify(r)} · ${j.lectures} lecture(s)`);
    const { j: j2, p: p2 } = passageSem({});
    await SM.semaineVendeur(p2);
    dit(j2.envois.length === 1, 'S1 … abonné ⇒ il part', j2.envois.length);
  });
  await essaie('S2 deux passages', async () => {
    const j = { envois: [], memo: null, lectures: 0 };
    const a = passageSem({ j }), b = passageSem({ j });
    const rs = await Promise.all([SM.semaineVendeur(a.p), SM.semaineVendeur(b.p)]);
    dit(j.envois.length === 1, 'S2 [69] deux passages qui se chevauchent ⇒ UN seul « Ta semaine »', JSON.stringify(rs));
  });

  // ══ W — LE BRANCHEMENT DANS LE CRON (api/ship-reminders.js, exécuté sur la fausse base) ═════════════════════
  const SR = await importer('api/ship-reminders.js');
  const { contexteVendeur } = await import(pathToFileURL(path.join(R, 'api/_lib/owner.js')).href);   // la MÊME instance que le cron
  await essaie('W1 porte d’accès', async () => {
    const O = '33333333-3333-4333-8333-333333333333';
    acces.set(O, false);
    let n = 0; const avant = global.fetch;
    global.fetch = async (u, o) => { if (/app_data/.test(String(u)) && /harvest|lbc_ventes|vc_ventes/.test(decodeURIComponent(String(u)))) n++; return avant(u, o); };
    let r;
    try { r = await contexteVendeur.run({ owner: O, compteurBilan: { reste: 5 } }, () => SR._banc.bilanDuMoisVendeur(PREMIER_DEC + 2 * J)); }
    finally { global.fetch = avant; }
    dit(r === 'abonnement' && n === 0, 'W1 [63] le cron : client parti ⇒ le bilan du mois s’arrête à la porte (« abonnement »), aucune vente lue', `${JSON.stringify(r)} · ${n} lecture(s)`);
  });
  await essaie('W2 réservation', async () => {
    const O = '44444444-4444-4444-8444-444444444444';
    const f = SR._banc && SR._banc.reserverMoisOuSemaine;
    dit(typeof f === 'function', 'W2 [69] la réservation du cron est exposée au banc (`_banc.reserverMoisOuSemaine`)');
    if (typeof f !== 'function') return;
    const rs = await Promise.all([1, 2, 3].map(() => contexteVendeur.run({ owner: O }, () => f('bilan_mois_envois', 'mois', '2026-11', { at: iso(PREMIER_DEC), issue: 'en-cours' }))));
    dit(rs.filter((x) => x === true).length === 1, 'W2 [69] trois passages simultanés ⇒ UN seul réserve (comparer-et-échanger sur `rev`)', JSON.stringify(rs));
    const memo = base.get(`${O}|bilan_mois_envois`);
    dit(!!(memo && memo.mois && memo.mois['2026-11'] && memo.mois['2026-11'].issue === 'en-cours'), 'W2 … le mois est noté « en cours »', JSON.stringify(memo));
    const encore = await contexteVendeur.run({ owner: O }, () => f('bilan_mois_envois', 'mois', '2026-11', { at: iso(PREMIER_DEC), issue: 'en-cours' }));
    dit(encore === false, 'W2 … un passage suivant voit « déjà »', encore);
  });

  // ══ N — LA NOTIFICATION DU DIMANCHE (le vrai `bilanDeLaSemaine`, faux Web Push) ═══════════════════════════════
  const DIM = Date.parse('2026-12-06T19:10:00+01:00');            // dimanche soir, 19 h 10 à Paris
  const LUN = Date.parse('2026-12-07T06:10:00+01:00');            // le rattrapage du lundi matin
  const MARDI = Date.parse('2026-12-01T15:00:00+01:00');
  const sub = (o) => ({ subs: [{ endpoint: `https://fcm.googleapis.com/fcm/send/banc-${o}`, keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } }] });
  const poserVendeur = (o) => {
    base.set(`${o}|main`, { vinted_pickup_done: {}, vinted_ship_done: {}, vinted_bords_shipped: {}, vinted_bords_hidden: {}, vrm_colis_collected: [], vinted_accounts_hidden: [],
      vrm_lbc_colis_done: {}, vrm_vc_colis_done: {}, vrm_vc_numeros: {}, vrm_vc_liens: {}, vrm_comptes_exclus: {}, vrm_roles_comptes: {}, vrm_ventes_importees: [], vrm_cycle_decisions: {} });
    base.set(`${o}|panel_accounts_off`, {});
    base.set(`${o}|lbc_ventes`, { ventes: {} });
    base.set(`${o}|vc_ventes`, { ventes: {} });
    base.set(`${o}|vc_listings`, { liens: {} });
    base.set(`${o}|push_subs`, sub(o));
  };
  const aPoster = (tx, ts, eur = 60) => ({ ...commande(tx, ts, eur), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action' });
  const ligneVentes = (uid, cap, orders) => ({ type: 'orders_sold', uid, domain: 'www.vinted.fr', capturedAt: iso(cap), payload: { my_orders: orders }, nItems: orders.length,
    resume: { at: iso(cap), txns: orders.filter((x) => x.transaction_user_status === 'needs_action').map((x) => String(x.transaction_id)) } });
  if (process.env.BANC_VOIR) process.on('exit', () => console.log(JSON.stringify(pushes.map((x) => [x.title, x.body]), null, 1)));
  const pushesDe = (o) => pushes.filter((x) => String(x.endpoint).endsWith(o) && /^bilan/.test(String(x.tag || '')));
  const enCtx = (o, f) => contexteVendeur.run({ owner: o }, f);

  await essaie('N1 Leboncoin seul', async () => {
    const L = '55555555-5555-4555-8555-555555555555';
    poserVendeur(L);
    base.set(`${L}|lbc_ventes`, { ventes: { L1: { txId: 'L1', isSeller: true, price: 4500, dateVente: iso(MARDI), stepStatus: 'done', at: iso(MARDI + H) }, L2: { txId: 'L2', isSeller: true, price: 6000, dateVente: iso(MARDI + J), stepStatus: 'done', at: iso(MARDI + J + H) } } });
    const r = await enCtx(L, () => SR._banc.bilanDeLaSemaine(DIM, true));
    const p = pushesDe(L);
    dit(p.length === 1 && /2/.test(String(p[0] && p[0].body)), 'N1 [5] un vendeur Leboncoin seul (2 ventes, aucun compte Vinted) reçoit SON bilan du dimanche', JSON.stringify(r) + ' ' + JSON.stringify(p.map((x) => x.body)));
    dit(!p.length || !/Vinted/i.test(p[0].title + ' ' + p[0].body), 'N1 … sans nommer Vinted', p[0] && p[0].body);
    const vide = '66666666-6666-4666-8666-666666666666';
    poserVendeur(vide);
    const r2 = await enCtx(vide, () => SR._banc.bilanDeLaSemaine(DIM, true));
    dit(pushesDe(vide).length === 0 && r2 === 'aucun compte lié', 'N1 … un compte sans rien de relié ne reçoit rien', JSON.stringify(r2));
  });

  await essaie('N2 colis gardés', async () => {
    const V = '77777777-7777-4777-8777-777777777777';
    poserVendeur(V);
    comptesVinted.set(V, [{ vinted_user_id: '9301', login: 'compte_invente_un' }, { vinted_user_id: '9302', login: 'compte_invente_deux_au_nom_long' }]);
    const sem0 = BS.semaineCourante(DIM);
    const ventes = [1, 2, 3, 4].map((i) => aPoster(String(8300000 + i), sem0.debut + i * 20 * H, 60 + i));
    base.set(`${V}|harvest_9301_orders_sold`, ligneVentes('9301', DIM - 30 * H, ventes));   // lu samedi : partiel
    const r = await enCtx(V, () => SR._banc.bilanDeLaSemaine(DIM, true));
    const p = pushesDe(V);
    const corps = String(p[0] && p[0].body || '');
    dit(p.length === 1 && /4 colis/.test(corps) && corps.length <= 90, 'N2 [4] comptes pas relus + 4 colis : la ligne « 4 colis à envoyer » reste dans le corps RENDU (≤ 90)', JSON.stringify(r) + ' ' + JSON.stringify(corps));
    dit(!/compte_invente/.test(corps), 'N2 … les comptes pas relus ne mangent plus le corps (l’écran « Ma semaine » les nomme)', corps);
  });

  await essaie('N3 langue du compte', async () => {
    const D = '88888888-8888-4888-8888-888888888888';
    poserVendeur(D);
    langues.set(D, 'de');
    comptesVinted.set(D, [{ vinted_user_id: '9401', login: 'konto_erfunden' }]);
    const sem0 = BS.semaineCourante(DIM);
    base.set(`${D}|harvest_9401_orders_sold`, ligneVentes('9401', DIM - H, [commande(8400001, sem0.debut + 30 * H, 50), aPoster('8400002', sem0.debut + 50 * H, 70)]));
    await enCtx(D, () => SR._banc.bilanDeLaSemaine(DIM, true));
    const p = pushesDe(D);
    const tout = String(p[0] && (p[0].title + ' | ' + p[0].body) || '');
    dit(p.length === 1 && /Woche/.test(tout) && /Paket/.test(tout) && !/Ta semaine|Vendu|colis/.test(tout), 'N3 [6] un compte en allemand reçoit le bilan de la semaine en allemand', tout);
  });

  await essaie('N4 appareils illisibles', async () => {
    const P = '99999999-9999-4999-8999-999999999999';
    poserVendeur(P);
    comptesVinted.set(P, [{ vinted_user_id: '9501', login: 'compte_invente_p' }]);
    const sem0 = BS.semaineCourante(DIM);
    base.set(`${P}|harvest_9501_orders_sold`, ligneVentes('9501', DIM - H, [commande(8500001, sem0.debut + 30 * H, 50)]));
    // La base flanche APRÈS le mémo : la lecture des appareils répond 522.
    panne = (u) => (/id=eq\.push_subs/.test(decodeURIComponent(u)) && new RegExp(P).test(u) && base.get(`${P}|bilan_semaine_dedup`) ? new Response('<html>522</html>', { status: 522 }) : undefined);
    let r1;
    try { r1 = await enCtx(P, () => SR._banc.bilanDeLaSemaine(DIM, true)); } finally { panne = null; }
    const memo = base.get(`${P}|bilan_semaine_dedup`);
    dit(pushesDe(P).length === 0 && !(memo && memo.semaine === sem0.lundi), 'N4 [7] dimanche, appareils illisibles : rien de remis ⇒ le mémo de la semaine est RENDU', JSON.stringify(r1) + ' mémo=' + JSON.stringify(memo));
    const r2 = await enCtx(P, () => SR._banc.bilanDeLaSemaine(LUN, false));
    dit(pushesDe(P).length === 1, 'N4 … la base revenue, le lundi RATTRAPE (une fois)', JSON.stringify(r2));
    await enCtx(P, () => SR._banc.bilanDeLaSemaine(LUN + 2 * H, false));
    dit(pushesDe(P).length === 1, 'N4 … et jamais deux fois', pushesDe(P).length);
  });

  await essaie('N5 corps long', async () => {
    const NR = await importer('api/_lib/notif-redaction.js');
    const NB = await importer('api/_lib/notif-belle.js');
    const d = { sorte: 'bilanSemaine', lundi: '2026-11-30', dimanche: '2026-12-06', colis: { n: 7, auMoins: false }, vendu: { n: 12, eur: 1845.5, auMoins: true }, recu: { eur: 1610.2, auMoins: true }, dorment: { n: 23, auMoins: true } };
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const r = NR.rediger(d, { langue: l });
      const e = r && NB.embellir({ title: r.title, body: r.body }, 'bilan');
      dit(!!e && /\b7\b/.test(e.body) && e.body.length <= 90 && e.title.length <= 40, `N5 [4/6] « ${l} » : corps trop long pour tout dire ⇒ « 7 colis » reste en tête (≤ 90), titre ≤ 40`, JSON.stringify(e));
    }
  });

  // ══ R — LES COLIS À RETIRER DES E-MAILS (élément 14) ════════════════════════════════════════════════════════
  const LUN7 = Date.parse('2026-12-07T06:10:00+01:00');
  const ARR = Date.parse('2026-12-01T09:00:00+01:00'), PHOTO = Date.parse('2026-12-01T20:00:00+01:00'), RETRAIT = Date.parse('2026-12-03T15:00:00+01:00');
  const photo = { at: PHOTO, colis: [['2026-12-12', ARR, 'mondialrelay', 'e:12345678', 1], ['2026-12-12', ARR, 'mondialrelay', 'e:XW123456789TS', 1]], aVerifier: 0 };
  await essaie('R1 photo non relue', async () => {
    const c = M.colisDuResume({ vrm_colis_retirer: photo }, LUN7);
    dit(c && c.etat !== 'su', 'R1 [14] photo de l’app vieille de 6 jours, non relue ⇒ jamais « sûre » (au moins)', JSON.stringify(c));
    const s0 = { vendu: { etat: 'su', n: 1, eur: 50 }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'su', n: 0 }, aRetirer: c };
    const l = SM.lignesSemaine(s0, 'fr').find((x) => /retirer/i.test(x[0]));
    dit(!!l && /au moins/i.test(l[1]) && !SM.chiffresSurs(s0), 'R1 … l’e-mail dit « au moins 2 », et « pendant ton absence » ne le prend pas pour sûr', JSON.stringify(l));
  });
  await essaie('R1b colis arrivés depuis la photo', async () => {
    // (29 déc., revue api-sécurité) La composition du widget : la photo relue + les colis ARRIVÉS depuis (e-mail du transporteur,
    // achat capté au point relais). L'outil Claude « colis » et les e-mails disaient « 2, complet » quand le widget disait 3.
    const rien = () => false;
    const a = M.colisDuResume({ vrm_colis_retirer: photo }, LUN7, { sorti: rien, leve: rien, nouveaux: 1, nouveauxDouteux: false });
    dit(a && a.etat === 'su' && a.n === 3, 'R1b un colis arrivé depuis la photo (app fermée) s’ajoute : 2 + 1 = 3, comme le widget', JSON.stringify(a));
    const b = M.colisDuResume({ vrm_colis_retirer: photo }, LUN7, { sorti: rien, leve: rien, nouveaux: null });
    dit(b && b.etat === 'partiel' && b.n === 2, 'R1b … arrivées illisibles ⇒ « au moins 2 », jamais complet', JSON.stringify(b));
    const c = M.colisDuResume({ vrm_colis_retirer: photo }, LUN7, { sorti: rien, leve: rien, nouveaux: 1, nouveauxDouteux: true });
    dit(c && c.etat === 'partiel', 'R1b … les deux moitiés d’un même colis possibles ⇒ « au moins »', JSON.stringify(c));
  });
  await essaie('R2 relue comme le widget', async () => {
    const O = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    poserVendeur(O);
    base.set(`${O}|main`, { ...base.get(`${O}|main`), vrm_colis_retirer: photo, vrm_colis_collected: [], vinted_pickup_done: {} });
    for (const n of ['12345678', 'XW123456789TS']) base.set(`${O}|email_track_mondialrelay_${n}`, { status: 'delivered', suivi: n, carrier: 'mondialrelay', subject: 'Votre colis a été retiré', statusLabel: 'Colis retiré', receivedAt: iso(RETRAIT), emailAt: iso(RETRAIT), sens: 'entrant' });
    const W = await import(pathToFileURL(path.join(R, 'api/widget.js')).href);
    dit(typeof W.relectureRetraits === 'function', 'R2 [14] la relecture du widget est partagée (`relectureRetraits`)');
    if (typeof W.relectureRetraits !== 'function') return;
    const rel = await enCtx(O, () => W.relectureRetraits(base.get(`${O}|main`)));
    const c = M.colisDuResume(base.get(`${O}|main`), LUN7, rel);
    dit(c && c.etat === 'su' && c.n === 0, 'R2 … les 2 colis retirés le 3 (e-mails rangés) ⇒ « Colis à retirer : 0 », le chiffre du widget', JSON.stringify(c));
    const f = SR._banc && SR._banc.semaineEssai;
    // semaineEssai lit l'heure (Date.now) : on la fige au lundi 7 déc. pour que la photo y soit encore « à retirer ».
    const vraiNow = Date.now; Date.now = () => LUN7;
    let sEssai = null;
    try { sEssai = typeof f === 'function' ? await f(O, Date.parse('2026-11-30T00:00:00+01:00'), Date.parse('2026-12-07T00:00:00+01:00')) : null; } finally { Date.now = vraiNow; }
    dit(!!(sEssai && sEssai.aRetirer && sEssai.aRetirer.n === 0), 'R2 … le cron (« pendant ton absence ») relit aussi la photo', JSON.stringify(sEssai && sEssai.aRetirer));
  });

  // ══ Q — LE PLAFOND DU JOUR TENU EN BASE (défaut 66) ═════════════════════════════════════════════════════════════
  const NEUTRE = '00000000-0000-0000-0000-000000000000';
  const LUNQ = Date.parse('2026-12-07T05:07:00+01:00');
  await essaie('Q1 relances du lundi', async () => {
    base.delete(`${NEUTRE}|vrm_emails_jour`);
    const f = SR._banc && SR._banc.partDuPassage;
    dit(typeof f === 'function', 'Q1 [66] la part du bilan se PREND sur le jour (`_banc.partDuPassage`)');
    if (typeof f !== 'function') return;
    // 7 relances GitHub (autres = 0) + le cron global (40 e-mails de l'essai/cycle/inscrits), chacune utilise TOUTE sa part.
    const parts = [];
    for (let i = 0; i < 8; i++) parts.push((await f({ maintenant: LUNQ + i * 30 * 60000, autres: i === 1 ? 40 : 0 })).part);
    const total = parts.reduce((a, b) => a + b, 0);
    dit(total <= 150 && total + 40 <= 300 && parts[0] === 150, 'Q1 [66] huit appels le même lundi (7 relances + le cron) ⇒ 150 bilans au plus pour la JOURNÉE (avant : 150 par appel)', parts);
  });
  await essaie('Q2 rendue, lue, demain', async () => {
    base.delete(`${NEUTRE}|vrm_emails_jour`);
    const f = SR._banc && SR._banc.partDuPassage, g = SR._banc && SR._banc.rendrePartDuPassage;
    if (typeof f !== 'function' || typeof g !== 'function') { dit(false, 'Q2 [66] la part non utilisée se rend (`_banc.rendrePartDuPassage`)'); return; }
    const p1 = await f({ maintenant: LUNQ, autres: 200 });
    dit(p1.part === 100, 'Q2 [66] 200 e-mails de l’essai déjà partis ⇒ 100 bilans au plus (300 au total)', p1);
    await g(p1, 90);                                  // 10 envoyés, 90 rendus
    const p2 = await f({ maintenant: LUNQ + H, autres: 0 });
    dit(p2.part === 90, 'Q2 … 10 envoyés, le reste RENDU ⇒ le passage suivant reprend 90', p2);
    const p3 = await f({ maintenant: LUNQ + J, autres: 0 });
    dit(p3.part === 150, 'Q2 … le lendemain (Paris), le compteur repart', p3);
    panne = (url) => (/vrm_emails_jour/.test(decodeURIComponent(url)) ? rep('<html>522</html>', 522) : undefined);
    let p4; try { p4 = await f({ maintenant: LUNQ + 2 * J, autres: 0 }); } finally { panne = null; }
    dit(p4 && p4.part === 0, 'Q2 … compteur illisible ⇒ « pas su » ⇒ aucun bilan ce passage (jamais 150 par défaut)', p4);
  });

  // ══ P — LES CLIENTS PARTIS, BORNÉS EN TEMPS, DANS UN ORDRE QUI TOURNE (défaut 67) ════════════════════════════════
  const CP = await importer('api/_lib/clients-partis.js');
  const uu = (i) => `${(0x10000000 + i * 1234567).toString(16).padStart(8, '0').slice(-8)}-1111-4222-8333-${String(i).padStart(12, '0')}`;
  abos.length = 0;
  for (let i = 0; i < 500; i++) abos.push({ owner: uu(i), statut: 'canceled', client_stripe: 'cus_' + i, abonnement_stripe: 'sub_' + i, mode_test: false });
  const passagePartis = async (jourMs, budget) => {
    let t = 0; const vus = [];
    const stripe = async (m, chemin, q) => {
      t += 100;                                       // une lecture Stripe = 100 ms
      if (q && q.customer) return { ok: true, data: { data: [] } };
      const i = Number(String(chemin).replace(/^subscriptions\/sub_/, ''));
      vus.push(i);
      return { ok: true, data: { id: 'sub_' + i, customer: 'cus_' + i, status: 'canceled', ended_at: Math.floor((jourMs - 40 * J) / 1000) } };
    };
    // (30 déc.) Le passage s'arrête désormais sans SMTP et tant que l'accès est offert (audit-purge-inactifs) : ici, le TEMPS
    // d'un passage qui travaille — SMTP inventé, accès payant, accès du vendeur coupé.
    const r = await CP.passageClientsPartis({ maintenant: jourMs, accesOffert: false, acces: async () => false, env: { SUPABASE_SERVICE_KEY: 'banc', VRM_OWNER_UID: 'ffffffff-ffff-4fff-8fff-ffffffffffff', RELANCES_SMTP_HOTE: 'smtp.exemple.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'vrm@exemple.test' }, stripe, envoyer: async () => ({ issue: 'envoye' }), adresse: async () => ({ etat: 'ok', email: 'x@exemple.invalid', langue: 'fr' }), jusqua: 10000, horloge: () => t });
    return { r, vus, t };
  };
  await essaie('P1 temps compté', async () => {
    const { r, vus } = await passagePartis(LUNQ);
    dit(r && r.fait === true && vus.length <= 60 && (r.ignores || {})['temps du passage'] > 0, 'P1 [67] 500 abonnements finis, 10 s de temps ⇒ le passage s’arrête au temps (avant : 1 000 lectures Stripe, coupé par Vercel)', { vus: vus.length, ignores: r && r.ignores });
  });
  await essaie('P2 ordre qui tourne', async () => {
    const a = await passagePartis(LUNQ), b = await passagePartis(LUNQ + J);
    const communs = a.vus.filter((i) => b.vus.includes(i)).length;
    dit(a.vus.length > 0 && b.vus.length > 0 && communs < a.vus.length / 2, 'P2 [67] deux matins de suite ⇒ pas les mêmes lignes examinées (la coupe ne tombe plus au même endroit)', { lundi: a.vus.slice(0, 6), mardi: b.vus.slice(0, 6), communs });
  });

  // ══ C — LE CYCLE DE PAIEMENT : LES ÉCHÉANCES D'ABORD, PUIS UN ORDRE QUI TOURNE (défaut 68) ═════════════════════
  const CY = await importer('api/_lib/cycle-mails.js');
  await essaie('C1 essais de demain en « f… »', async () => {
    const lignesC = [];
    for (let i = 0; i < 1000; i++) lignesC.push({ owner: uu(i).replace(/^./, String(i % 10)), statut: 'active', plan: 'solo', fin_periode: iso(LUNQ + 20 * J), annule_fin_periode: false, mode_test: false, abonnement_stripe: 'sub_a' + i, client_stripe: 'cus_a' + i });
    for (let i = 0; i < 20; i++) lignesC.push({ owner: 'f' + uu(i + 2000).slice(1), statut: 'trialing', plan: 'solo', fin_periode: iso(LUNQ + 30 * H), annule_fin_periode: false, mode_test: false, abonnement_stripe: 'sub_f' + i, client_stripe: 'cus_f' + i });
    lignesC.sort((x, y) => (x.owner < y.owner ? -1 : 1));
    let t = 0; const j1 = [];
    const stripe = async (m, chemin) => {
      t += 100;
      const id = String(chemin).replace(/^subscriptions\//, '');
      const essai = id.startsWith('sub_f');
      return { ok: true, data: essai
        ? { id, customer: 'cus_' + id.slice(4), status: 'trialing', trial_start: Math.floor((LUNQ - 6 * J) / 1000), trial_end: Math.floor((LUNQ + 30 * H) / 1000), cancel_at_period_end: false }
        : { id, customer: 'cus_' + id.slice(4), status: 'active', current_period_end: Math.floor((LUNQ + 20 * J) / 1000), cancel_at_period_end: false, default_payment_method: null } };
    };
    const deps = { cfg: { pret: true, modeTest: false }, service: 'banc', lireEnvois: async () => ({}), lireChoix: async () => ({}), adresse: async () => ({ etat: 'ok', email: 'x@exemple.invalid', langue: 'fr' }),
      reserver: async () => ({ reserve: true }), conclure: async () => true, envoyer: async (m) => { j1.push(m); return { issue: 'envoye' }; } };
    const r = await CY.passageCycle({ maintenant: LUNQ, deps, stripe, pret: true, lister: async () => lignesC, proprio: new Set(), jusqua: 10000, horloge: () => t });
    const essaisVus = Object.values((r && r.issues && (r.issues['essai-j1'] || null)) || {}).reduce((a, b) => a + b, 0);
    dit(essaisVus === 20, 'C1 [68] 1 000 abonnés à jour, 20 essais qui finissent demain (uuid « f… »), 10 s ⇒ les 20 « ton essai finit demain » sont examinés (avant : 0, coupé au temps)', { essaisJ1: essaisVus, envois: j1.length, ignores: r && r.ignores });
  });
  await essaie('C2 ordre qui tourne', async () => {
    const tri = (jour) => CY.ordreCycle(abos.map((a) => ({ ...a, statut: 'active' })), jour).slice(0, 50).map((a) => a.owner);
    const a = typeof CY.ordreCycle === 'function' ? tri(LUNQ) : [], b = typeof CY.ordreCycle === 'function' ? tri(LUNQ + J) : [];
    dit(a.length === 50 && a.filter((o) => b.includes(o)).length < 25, 'C2 [68] sans échéance, deux matins de suite ⇒ pas les mêmes premières lignes (carte qui expire des uuid hauts)', { lundi: a.slice(0, 3), mardi: b.slice(0, 3) });
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-mails-bilan-masse : ${okN} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
