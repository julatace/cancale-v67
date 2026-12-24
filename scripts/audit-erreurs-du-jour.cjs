// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ERREURS DU JOUR » (24 déc. 2026, propositions 49 et 50)
//  node scripts/audit-erreurs-du-jour.cjs            (tout ; ~5 s)
//  node scripts/audit-erreurs-du-jour.cjs --prouve   (+ chaque mutation de la règle doit rendre l'audit ROUGE)
// ════════════════════════════════════════════════════════════════════════════
//  R. LA RÈGLE (api/_lib/erreurs-du-jour.js, exécutée) : une cause = un type d'erreur (les noms minifiés et les chiffres
//     n'en font pas deux) ; vendeurs DISTINCTS sur 24 h ; 1re fois cherchée sur 7 j ; le propriétaire, le neutre et le
//     bruit écartés ; un vendeur n'est qu'un identifiant de 6 signes (aucun UUID, aucun e-mail ne sort) ; les e-mails du
//     jour lus seulement si la ligne est D'AUJOURD'HUI (sinon « — » et la raison, jamais 0) ; une source pas lue = « pas
//     su » (jamais une liste vide).
//  S. LA ROUTE exécutée contre un faux Supabase qui sert la vraie FORME (projections, `Range`, 404 de la 070, demandes
//     scellées) : un autre compte ⇒ 403 et RIEN n'est lu ; le propriétaire ⇒ les quatre sources réunies.
//  M. LE MATIN : une notification par jour de Paris (réservée AVANT d'envoyer ; réservation ratée ⇒ rien), les 7
//     premiers matins toujours, ensuite seulement s'il y a quelque chose à dire ; branché dans le passage du matin
//     (`globales && !soir && !reveil`), sans nouveau `moment`, sans 13e fonction.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let echecs = 0;
const dit = (ok, nom, detail = '') => { if (!ok) echecs++; if (!process.env.AUDIT_MUET) console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && detail ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); return ok; };
const PROPRIO = '11111111-1111-4111-8111-111111111111';
const V1 = '22222222-2222-4222-8222-222222222222', V2 = '33333333-3333-4333-8333-333333333333', V3 = '44444444-4444-4444-8444-444444444444';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const MAINTENANT = Date.parse('2026-12-31T07:00:00Z');
const h = (n) => new Date(MAINTENANT - n * 3600e3).toISOString();
const ENV = { SUPABASE_URL: 'https://faux.supabase.co', SUPABASE_SERVICE_KEY: 'cle-service-essai', VRM_OWNER_UID: PROPRIO, VRM_USAGE_SEL: 'sel-essai' };

async function partieR(M) {
  const opts = { maintenant: MAINTENANT, proprio: PROPRIO, idDe: (o) => M.idCourt(o, ENV) };
  const lignes = [
    { owner: V1, message: "Cannot read properties of undefined (reading 'Ab') /assets/App-x1y2z3a4.js 12", ecran: 'ventes', navigateur: 'iOS Safari', version: '2026.12.24', at: h(2), n: '3' },
    { owner: V2, message: "Cannot read properties of undefined (reading 'Qz') /assets/App-q9w8e7r6.js 99", ecran: 'ventes', navigateur: 'Windows Chrome', version: '2026.12.24', at: h(5) },
    { owner: V2, message: "Cannot read properties of undefined (reading 'Qz') /assets/App-q9w8e7r6.js 99", ecran: 'ventes', navigateur: 'Windows Chrome', version: '2026.12.24', at: h(6) },
    { owner: V1, message: "Cannot read properties of undefined (reading 'Ab') /assets/App-x1y2z3a4.js 12", ecran: 'ventes', at: h(100) },    // il y a 4 jours : la 1re fois
    { owner: V3, message: 'b is not a function', ecran: 'colis', origine: 'demarrage', at: h(1) },
    { owner: PROPRIO, message: 'erreur du propriétaire seul', ecran: 'ventes', at: h(1) },
    { owner: NEUTRE, message: 'erreur neutre', ecran: 'ventes', at: h(1) },
    { owner: V1, message: 'Failed to fetch', ecran: 'ventes', at: h(1) },
    { owner: V1, message: 'ResizeObserver loop limit exceeded', at: h(1) },
    { owner: V2, message: 'vieille erreur finie', ecran: 'ventes', at: h(30) },
    { owner: V3, message: 'Échec pour julien@exemple.fr tx 123456789', ecran: 'achats', at: h(3) },
  ];
  const app = M.causesApp(lignes, opts);
  const titre = app.find((c) => /Cannot read properties/.test(c.titre));
  dit(Array.isArray(app) && app.filter((c) => /Cannot read properties/.test(c.titre)).length === 1, 'R1 les noms minifiés et les chiffres ne font pas deux causes', app.map((c) => c.titre));
  dit(titre && titre.vendeurs === 2 && titre.fois === 5, 'R2 vendeurs DISTINCTS sur 24 h (2) et fois additionnées (3+1+1)', titre);
  dit(titre && titre.premier === h(100) && titre.dernier === h(2) && titre.nouveau === false, 'R3 1re fois cherchée sur 7 jours (il y a 4 j) ⇒ pas « nouvelle »', titre);
  dit(!app.some((c) => /propriétaire|neutre|Failed to fetch|ResizeObserver|vieille/.test(c.titre)), 'R4 propriétaire, neutre, bruit et cause sans erreur sur 24 h écartés', app.map((c) => c.titre));
  const bloq = app.find((c) => c.bloque > 0);
  dit(bloq && bloq.geste === 'ouverture' && bloq.nouveau === true, 'R5 une ouverture bloquée : geste « ouverture », nouvelle', bloq);
  const texte = JSON.stringify(app);
  dit(!/[0-9a-f]{8}-[0-9a-f]{4}-/.test(texte) && !/@exemple/.test(texte) && !/123456789/.test(texte), 'R6 aucun UUID, aucun e-mail, aucune suite de chiffres ne sort', texte.slice(0, 300));
  dit(app.every((c) => c.ids.every((x) => /^[0-9a-f]{6}$/.test(x))) && titre && titre.ids.length === 2, 'R7 un vendeur = un identifiant de 6 signes', titre && titre.ids);
  dit(/^[0-9a-f]{6}$/.test(M.idCourt(V1, ENV)) && M.idCourt(V1, ENV) !== M.idCourt(V2, ENV) && M.idCourt(V1, ENV) === M.idCourt(V1.toUpperCase(), ENV), 'R8 deux vendeurs ⇒ deux identifiants', [M.idCourt(V1, ENV), M.idCourt(V2, ENV)]);
  dit(M.causesApp(null, opts) === null, 'R9 plantages pas lus ⇒ null (pas su), jamais []');

  // L'extension (070) : une empreinte par vendeur, des heures.
  const E1 = 'a'.repeat(32), E2 = 'b'.repeat(32);
  const ext = M.causesExt([
    { heure: h(3), vendeur: E1, fonction: 'favoris', version: '5.799.0', type: 'forme-changee', champ: 'items.price', n: 4 },
    { heure: h(2), vendeur: E2, fonction: 'favoris', version: '5.800.0', type: 'forme-changee', champ: 'items.price', n: 2 },
    { heure: h(120), vendeur: E1, fonction: 'favoris', version: '5.798.0', type: 'forme-changee', champ: 'items.price', n: 1 },
    { heure: h(50), vendeur: E1, fonction: 'publier', version: '5.799.0', type: 'exception', champ: '', n: 9 },
  ], { maintenant: MAINTENANT });
  dit(Array.isArray(ext) && ext.length === 1 && ext[0].vendeurs === 2 && ext[0].fois === 6, 'R10 extension : une cause par fonction·type·champ, toutes versions, 2 vendeurs, 6 fois sur 24 h', ext);
  dit(ext[0] && ext[0].premier === h(120) && ext[0].geste === 'siteChange' && ext[0].ids.includes('aaaaaa'), 'R11 extension : 1re fois sur 7 j, geste « le site a changé », identifiant = empreinte', ext[0]);
  dit(M.causesExt(null) === null, 'R12 pannes pas lues ⇒ null');

  // L'autodiagnostic.
  const lec = M.causesLecture([
    { owner: V1, pl: [{ c: 'commandes_vente', s: '404', p: '/api/v2/my_orders', n: 3, at: MAINTENANT - 3600e3, v: '5.799.0' }] },
    { owner: V2, pl: [{ c: 'commandes_vente', s: '404', p: '/api/v2/my_orders', n: 5, at: MAINTENANT - 7200e3 }, { c: 'x', s: '1', p: 'mauvais chemin avec espace', at: MAINTENANT }] },
    { owner: PROPRIO, pl: [{ c: 'commandes_vente', s: '404', p: '/api/v2/my_orders', n: 3, at: MAINTENANT }] },
  ], opts);
  dit(Array.isArray(lec) && lec.length === 1 && lec[0].vendeurs === 2 && lec[0].fois === 8 && lec[0].geste === 'lecture', 'R13 lectures ratées : regroupées, propriétaire écarté, forme fausse écartée', lec);

  // Les demandes.
  const dem = M.causesDemandes([{ de: V1, at: h(1), traitee: false }, { de: V1, at: h(2), traitee: true }, { de: V2, at: h(30) }], opts);
  dit(dem.length === 1 && dem[0].fois === 2 && dem[0].vendeurs === 1 && dem[0].details.attente === 1 && dem[0].geste === 'repondre', 'R14 demandes du jour : 2 reçues, 1 vendeur, 1 sans réponse', dem);
  dit(M.causesDemandes([], opts).length === 0 && M.causesDemandes(null, opts) === null, 'R15 aucune demande ⇒ [] ; pas lues ⇒ null');

  // Les e-mails du jour.
  const auj = M.emailsDuJour({ jour: '2026-12-31', autres: '41', bilan: '9' }, { maintenant: MAINTENANT, env: ENV });
  dit(auj.etat === 'lu' && auj.n === 50 && auj.plafond === 300, 'R16 e-mails : la ligne d’aujourd’hui ⇒ 41 + 9 = 50 / 300', auj);
  const hier = M.emailsDuJour({ jour: '2026-12-30', autres: 200, bilan: 0 }, { maintenant: MAINTENANT, env: ENV });
  dit(hier.etat === 'pas-su' && hier.raison === 'pasEncore' && hier.n === undefined, 'R17 e-mails : la ligne d’hier ⇒ « — » (pas encore compté), jamais 200 ni 0', hier);
  dit(M.emailsDuJour(undefined, { maintenant: MAINTENANT, env: ENV }).raison === 'base' && M.emailsDuJour(null, { maintenant: MAINTENANT, env: ENV }).raison === 'jamais', 'R18 e-mails : illisible ⇒ « base », absente ⇒ « jamais »');
  dit(M.emailsDuJour({ jour: '2026-12-31', autres: 1 }, { maintenant: MAINTENANT, env: { VRM_EMAILS_PAR_JOUR: '500' } }).plafond === 500, 'R19 le plafond suit VRM_EMAILS_PAR_JOUR');

  // L'assemblage.
  const a = M.assemblerErreursDuJour({ app, ext, lecture: null, demandes: dem, emails: auj, raisons: { lecture: 'base' }, maintenant: MAINTENANT });
  dit(a.sources.lecture.etat === 'pas-su' && a.resume.complet === false && a.sources.app.etat === 'lu', 'R20 une source pas lue ⇒ « pas su » et le total n’est pas complet', a.sources);
  dit(a.causes[0].bloque > 0, 'R21 l’ouverture bloquée vient en premier', a.causes[0]);
  dit(a.resume.causes === app.length + ext.length && a.resume.demandes === 2, 'R22 résumé : causes d’erreur (demandes à part)', a.resume);
  return { app, ext };
}

// ── S. LA ROUTE, CONTRE UN FAUX SUPABASE ──
async function partieS(M, D) {
  const sceau = (owner, id, d) => D.sceauDemande(owner, id, d, ENV.SUPABASE_SERVICE_KEY);
  const idDem = 'demande_aide_2026123106_1';
  const dem = { texte: 'Ça ne marche pas', version: '2026.12.24', extension: '5.799.0', ecran: 'ventes', navigateur: 'Chrome', depuis: '', at: h(1) };
  dem.sceau = sceau(V1, idDem, dem);
  const appels = [];
  const rep = (corps, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => corps, text: async () => JSON.stringify(corps), headers: { get: () => null } });
  const fetcher = async (url, o = {}) => {
    const u = decodeURIComponent(String(url));
    appels.push(u);
    if (/vrm_reglages/.test(u)) return rep([]);
    if (/id=like\.plantage\\?_/.test(u)) {
      if (!/select=owner,message:data->>message/.test(u) || /select=data(&|$)/.test(u)) return rep({ erreur: 'forme' }, 400);
      return rep([{ owner: V1, message: 'x is not defined', ecran: 'ventes', at: h(1) }, { owner: V2, message: 'Maximum call stack size exceeded', ecran: 'colis', at: h(2) }]);
    }
    if (/vrm_ext_pannes/.test(u)) return rep({ message: 'relation does not exist' }, 404);
    if (/id=like\.ext\\?_appareil\\?_/.test(u)) {
      if (!/pl:data->pl/.test(u)) return rep({ erreur: 'forme' }, 400);
      return rep([{ owner: V3, id: 'ext_appareil_0123456789abcdef', pl: [{ c: 'annonces', s: '410', p: '/api/v2/wardrobe', n: 3, at: MAINTENANT - 600e3 }] }]);
    }
    if (/id=like\.demande_aide_/.test(u)) return rep([{ owner: V1, id: idDem, ...dem, extEtat: null, langue: null, plan: null, capture: null }]);
    if (/id=eq\.demandes_aide_suivi/.test(u)) return rep([]);
    if (/id=eq\.vrm_emails_jour/.test(u)) { if (!/jour:data->>jour/.test(u)) return rep({ erreur: 'forme' }, 400); return rep([{ jour: '2026-12-31', autres: '12', bilan: '30' }]); }
    return rep({ erreur: 'inattendu ' + u }, 500);
  };
  M.viderMemoireErreurs();
  let r = await M.routeErreursDuJour({ utilisateur: { id: V1 }, env: ENV, fetcher, maintenant: MAINTENANT });
  dit(r.code === 403 && appels.length === 0, 'S1 un vendeur ⇒ 403, et RIEN n’est lu avec la clé de service', `${r.code} ${appels.length}`);
  r = await M.routeErreursDuJour({ utilisateur: { id: PROPRIO }, env: ENV, fetcher, maintenant: MAINTENANT, frais: true });
  const e = r.corps && r.corps.erreurs;
  dit(r.code === 200 && e && e.sources.app.etat === 'lu' && e.causes.filter((c) => c.source === 'app').length === 2, 'S2 propriétaire : les plantages lus par la vraie projection', e && e.sources);
  dit(e && e.sources.ext.etat === 'pas-su' && e.sources.ext.raison === 'migration-070', 'S3 table 070 absente ⇒ « pas su : migration 070 », jamais « 0 panne »', e && e.sources.ext);
  dit(e && e.causes.some((c) => c.source === 'lecture' && c.code === '410'), 'S4 l’autodiagnostic lu dans les lignes d’appareil', e && e.causes);
  dit(e && e.causes.some((c) => c.source === 'demandes' && c.fois === 1), 'S5 la demande SCELLÉE est comptée', e && e.causes.map((c) => c.source));
  dit(e && e.emails.etat === 'lu' && e.emails.n === 42, 'S6 e-mails du jour : 12 + 30 = 42 / 300', e && e.emails);
  const lourdes = appels.filter((u) => /select=data(&|$)/.test(u) && !/id=eq\.demandes_aide_suivi/.test(u));
  dit(!lourdes.length && appels.some((u) => /plantage/.test(u)) && appels.some((u) => /ext.?_appareil/.test(u)), 'S7 aucune lecture `select=data` sur les lignes des vendeurs (§4.4) — seul le petit suivi du propriétaire', lourdes);
  const t = JSON.stringify(r.corps);
  dit(!t.includes(V1) && !t.includes(V2) && !t.includes(V3), 'S8 aucun UUID de vendeur dans la réponse', t.slice(0, 200));
  // Une demande dont le sceau est faux n'est pas comptée.
  const faux = async (url, o) => { const u = decodeURIComponent(String(url)); if (/id=like\.demande_aide_/.test(u)) return rep([{ owner: V1, id: idDem, ...dem, sceau: 'x'.repeat(32) }]); return fetcher(url, o); };
  M.viderMemoireErreurs();
  r = await M.routeErreursDuJour({ utilisateur: { id: PROPRIO }, env: ENV, fetcher: faux, maintenant: MAINTENANT, frais: true });
  dit(r.code === 200 && !r.corps.erreurs.causes.some((c) => c.source === 'demandes'), 'S9 une demande au sceau faux n’est pas comptée', r.corps.erreurs.causes.map((c) => c.source));
  // Une page de plantages ratée ⇒ « pas su ».
  const panne = async (url, o) => { const u = decodeURIComponent(String(url)); if (/id=like\.plantage\\?_/.test(u)) return rep('<html>522</html>', 522); return fetcher(url, o); };
  M.viderMemoireErreurs();
  r = await M.routeErreursDuJour({ utilisateur: { id: PROPRIO }, env: ENV, fetcher: panne, maintenant: MAINTENANT, frais: true });
  dit(r.code === 200 && r.corps.erreurs.sources.app.etat === 'pas-su' && r.corps.erreurs.resume.complet === false, 'S10 plantages illisibles ⇒ « pas su », jamais « aucune erreur »', r.corps.erreurs.sources.app);
}

// ── M. LE MATIN ──
async function partieM(M) {
  const memo = { v: null, lu: true };
  const envois = [];
  const reserver = async (deja, nouveau) => { if (!memo.lu) return { reserve: false, raison: 'pas-su' }; if (deja(memo.v)) return { reserve: false, raison: 'deja' }; memo.v = nouveau(memo.v); return { reserve: true }; };
  const vide = { resume: { causes: 0, nouvelles: 0, vendeurs: 0, demandes: 0, complet: true }, emails: { etat: 'lu', n: 10, plafond: 300 } };
  const plein = { resume: { causes: 2, nouvelles: 1, vendeurs: 3, demandes: 1, complet: true }, emails: { etat: 'lu', n: 50, plafond: 300 } };
  const passage = (jourIso, r) => M.passageErreursDuMatin({ proprietaire: PROPRIO, maintenant: Date.parse(jourIso), calculer: async () => r, reserver, envoyer: async (n) => { envois.push(n); return { ok: true }; } });
  let x = await passage('2026-12-25T06:00:00Z', vide);
  dit(x.envoye === true && envois.length === 1 && /rien de neuf/.test(envois[0].title) && /e-mails 10\/300/.test(envois[0].body), 'M1 1er matin du lancement : le résumé part, même vide, avec les e-mails', envois[0]);
  x = await passage('2026-12-25T09:00:00Z', plein);
  dit(x.deja === true && envois.length === 1, 'M2 même jour (relance du passage) ⇒ rien de plus', x);
  x = await passage('2026-12-31T06:00:00Z', vide);
  dit(x.envoye === true && envois.length === 2 && memo.v.matin === 7, 'M3 7e matin : encore envoyé', memo.v);
  x = await passage('2027-01-01T06:00:00Z', vide);
  dit(x.envoye === false && envois.length === 2 && memo.v.debut === '2026-12-25', 'M4 8e matin sans rien à dire ⇒ rien envoyé (le début du lancement est gardé)', memo.v);
  x = await passage('2027-01-02T06:00:00Z', plein);
  dit(x.envoye === true && envois.length === 3 && /2 causes/.test(envois[2].title) && /3 vendeurs touchés, 1 nouvelle/.test(envois[2].body) && envois[2].url === '/?tab=administration', 'M5 après la semaine : des erreurs ⇒ envoyé, vers l’Administration', envois[2]);
  x = await passage('2027-01-03T06:00:00Z', { ...vide, emails: { etat: 'lu', n: 250, plafond: 300 } });
  dit(x.envoye === true, 'M6 après la semaine : e-mails près du plafond (≥ 80 %) ⇒ envoyé', x);
  memo.lu = false;
  x = await passage('2027-01-04T06:00:00Z', plein);
  dit(x.fait === false && envois.length === 4, 'M7 mémo pas réservé ⇒ RIEN envoyé', x);
  memo.lu = true;
  x = await M.passageErreursDuMatin({ proprietaire: PROPRIO, maintenant: Date.parse('2027-01-05T06:00:00Z'), calculer: async () => null, reserver, envoyer: async (n) => { envois.push(n); } });
  dit(x.fait === false && envois.length === 4, 'M8 calcul raté ⇒ rien réservé, rien envoyé', x);
  x = await M.passageErreursDuMatin({ proprietaire: '', calculer: async () => plein, reserver, envoyer: async (n) => { envois.push(n); } });
  dit(x.fait === false && envois.length === 4, 'M9 propriétaire inconnu ⇒ rien');
  dit(/une source pas lue/.test(M.texteMatin({ ...vide, resume: { ...vide.resume, complet: false }, emails: { etat: 'pas-su' } }).body) && /e-mails —/.test(M.texteMatin({ ...vide, emails: { etat: 'pas-su' } }).body), 'M10 le texte dit « — » et la source pas lue');

  // Le branchement.
  const sr = fs.readFileSync(path.join(R, 'api/ship-reminders.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
  dit(/if \(globales && !soir && !reveil\) \{ try \{ erreursDuJour = await erreursDuMatin\(debutCron\)/.test(sr), 'M11 branché dans le passage du MATIN (`globales && !soir && !reveil`)');
  dit(/reserver: \(deja, nouveau\) => reserverDedup\(ID_MEMO_ERREURS_MATIN, deja, nouveau\)/.test(sr) && /sendPushToAll\(\{ \.\.\.notif, cat: 'signalement' \}\)/.test(sr.slice(sr.indexOf('async function erreursDuMatin'), sr.indexOf('async function erreursDuMatin') + 900)), 'M12 la journée se réserve par comparer-et-échanger ; la notification va au propriétaire (contexte), catégorie signalement');
  const cp = fs.readFileSync(path.join(R, 'api/compte.js'), 'utf8');
  dit(/quoi === 'erreurs-jour' \? await routeErreursDuJour\(\{ utilisateur,/.test(cp), 'S11 la route est dans `mode=pilotage` d’api/compte.js (aucune 13e fonction)');
  const fonctions = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js'));
  dit(fonctions.length <= 12, 'S12 12 fonctions api/ au plus', fonctions.length);
  const tp = fs.readFileSync(path.join(R, 'src/composants/TableauProprietaire.jsx'), 'utf8');
  dit(/<BlocErreursDuJour entetes=\{entetes\} fetcher=\{fetcher\}\/>/.test(tp), 'S13 la carte est montée en tête de l’Administration (Pilotage)');
}

async function tout(racine) {
  const imp = (f) => import(pathToFileURL(path.join(racine, f)).href + '?t=' + Date.now() + Math.random());
  const M = await imp('api/_lib/erreurs-du-jour.js');
  const D = await imp('api/_lib/demande-aide.js');
  await partieR(M); await partieS(M, D); await partieM(M);
}

// ── --prouve : chaque mutation de la règle doit rendre l'audit rouge ──
const MUTATIONS = [
  ['vendeurs distincts', 'vendeurs: c.vendeurs24.size,', 'vendeurs: c.fois24,'],
  ['propriétaire écarté', "(moi && owner === moi)) continue;\n    const t = Date.parse(l.at", "false) continue;\n    const t = Date.parse(l.at"],
  ['bruit écarté', 'if (!l || estBruit(l)) continue;', 'if (!l) continue;'],
  ['identifiant court', "return e ? e.slice(0, 6) : '';", 'return s;'],
  ['e-mails du jour seulement', 'if (ligne.jour !== jour) return', 'if (false) return'],
  ['source pas lue ≠ vide', 'if (!Array.isArray(lignes)) return null;\n  const depuis24 = maintenant - FENETRE_MS, depuis7 = maintenant - HISTOIRE_MS;\n  const moi', 'if (!Array.isArray(lignes)) return [];\n  const depuis24 = maintenant - FENETRE_MS, depuis7 = maintenant - HISTOIRE_MS;\n  const moi'],
  ['une fois par jour', 'const res = await reserver((d) => !!(d && d.jour === jour)', 'const res = await reserver((d) => false'],
  ['semaine du lancement', 'envoyerCeMatin = matin <= MATINS_TOUJOURS || dire;', 'envoyerCeMatin = true;'],
  ['porte propriétaire', "if (String((utilisateur && utilisateur.id) || '').toLowerCase() !== proprio) return { code: 403", "if (false) return { code: 403"],
];
async function prouver() {
  const src = path.join(R, 'api/_lib/erreurs-du-jour.js');
  const orig = fs.readFileSync(src, 'utf8');
  let rouges = 0;
  for (const [nom, de, vers] of MUTATIONS) {
    if (!orig.includes(de)) { console.log(`❌ mutation « ${nom} » : le texte à muter est introuvable`); echecs++; continue; }
    const tmp = path.join(R, 'api/_lib/erreurs-du-jour.mutation-' + process.pid + '.js');
    fs.writeFileSync(tmp, orig.replace(de, vers));
    const avant = echecs;
    process.env.AUDIT_MUET = '1';
    try {
      const M = await import(pathToFileURL(tmp).href + '?m=' + Math.random());
      const D = await import(pathToFileURL(path.join(R, 'api/_lib/demande-aide.js')).href);
      await partieR(M); await partieS(M, D); await partieM(M);
    } catch (e) { echecs++; }
    finally { fs.unlinkSync(tmp); delete process.env.AUDIT_MUET; }
    const rouge = echecs > avant;
    echecs = avant;
    if (rouge) rouges++;
    dit(rouge, `P mutation « ${nom} » ⇒ l’audit devient ROUGE`);
  }
  return rouges;
}

(async () => {
  await tout(R);
  if (process.argv.includes('--prouve')) await prouver();
  console.log(echecs ? `\n❌ audit-erreurs-du-jour : ${echecs} rouge(s)` : '\n✅ audit-erreurs-du-jour : tout est vert');
  process.exit(echecs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
