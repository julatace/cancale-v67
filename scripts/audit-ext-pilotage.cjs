// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE PILOTAGE DE L'EXTENSION CHEZ LES CLIENTS (23 déc. 2026, idées 2 à 5)
//  node scripts/audit-ext-pilotage.cjs            (tout ; ~10 s)
//  node scripts/audit-ext-pilotage.cjs --prouve   (+ chaque mutation de la règle doit rendre l'audit ROUGE)
// ════════════════════════════════════════════════════════════════════════════
//  R. LA RÈGLE (src/extension/pilotageRegle.js) : la version proposée (étapes, retour, aucune boucle : la version cible
//     installée ⇒ plus rien), l'avancée automatique (24 h ET zéro panne LUE ; « pas su » n'avance pas), la forme des
//     signaux de panne (aucun identifiant, aucun e-mail, tout le lot refusé s'il est mal formé), le groupement.
//  S. LA VRAIE ROUTE (api/compte.js → handler) EXÉCUTÉE contre un faux Supabase : porte publique (signée avec une clé
//     d'essai, sinon `sig: null`), Administration (propriétaire seul, 403 sinon), chaque geste journalisé et réversible,
//     lecture ratée ⇒ 503 et RIEN d'écrit, comparer-et-échanger, pannes (session, forme, empreinte sans uid, plafond,
//     migration absente ⇒ 503 `migration-070`).
//  P. LA MIGRATION 070 sur un PostgreSQL jetable : RLS, fermée à anon/authenticated, plafond de 30 lignes par heure,
//     un lot mal formé n'écrit rien, rejouable.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let echecs = 0;
const dit = (ok, nom, detail = '') => { if (!ok) echecs++; if (!process.env.AUDIT_MUET) console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && detail ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); return ok; };
const PROPRIO = '11111111-1111-4111-8111-111111111111';
const AUTRE = '22222222-2222-4222-8222-222222222222';

// ── R. LA RÈGLE ──────────────────────────────────────────────────────────────────────────────────────────────────────
function partieR(g) {
  const { cibleExtension: C, deploiementEffectif: D, normaliserPannes: N, grouperPannes: G } = g;
  const B = '5.762.0', A = '5.761.0', Z = '5.760.0';
  const arch = [B, A, Z];
  let x = C({ installee: A, build: B, dep: { tous: A }, proprio: true, archivees: arch });
  dit(x.action === 'maj' && x.version === B, 'R1 le propriétaire se voit proposer la nouvelle version d’abord', x);
  x = C({ installee: A, build: B, dep: { tous: A }, proprio: false, archivees: arch });
  dit(x.action === 'aucune' && x.version === A, 'R2 un client n’est pas invité tant qu’elle n’est pas proposée à tous', x);
  x = C({ installee: Z, build: B, dep: { tous: A }, proprio: false, archivees: arch });
  dit(x.action === 'maj' && x.version === A, 'R3 un client en retard est invité à la version proposée à tous, pas plus haut', x);
  x = C({ installee: Z, build: B, dep: null, proprio: false, archivees: arch });
  dit(x.action === 'maj' && x.version === B, 'R4 déploiement pas lu ⇒ comme avant (la version de l’app)', x);
  x = C({ installee: A, build: B, dep: { tous: '9.0.0' }, proprio: false, archivees: arch });
  dit(x.version === B, 'R5 jamais une version plus haute que celle de l’app', x);
  x = C({ installee: B, build: B, dep: { tous: B, retour: A }, proprio: true, archivees: arch });
  dit(x.action === 'revenir' && x.version === A, 'R6 retour : la version d’avant proposée à tous, propriétaire compris', x);
  // Aucune boucle : on applique l'action proposée, on redemande ⇒ « aucune », pour chaque cas, en 2 tours au plus.
  const cas = [[B, { tous: A, retour: A }, false], [Z, { tous: A, retour: A }, false], [B, { tous: A }, true], [Z, { tous: A }, false], [Z, null, false], [B, { tous: B, retour: Z }, true], ['5.759.0', { retour: A }, false]];
  let boucle = null;
  for (const [i0, dep, proprio] of cas) {
    let i = i0;
    for (let tour = 0; tour < 3; tour++) {
      const y = C({ installee: i, build: B, dep, proprio, archivees: arch });
      if (y.action === 'aucune') break;
      if (tour === 2) boucle = { i0, dep };
      i = y.version;
    }
  }
  dit(boucle === null, 'R7 aucune boucle : la version proposée installée ⇒ plus rien n’est proposé', boucle);
  x = C({ installee: A, build: B, dep: { retour: A }, proprio: false, archivees: arch });
  dit(x.action === 'aucune', 'R8 retour déjà installé ⇒ ni « revenir » ni « mettre à jour »', x);
  x = C({ installee: B, build: B, dep: { tous: B }, proprio: false, archivees: arch });
  dit(x.action === 'aucune', 'R9 hors retour, jamais « revenir » (une version plus haute n’est pas rabaissée)', x);
  x = C({ installee: B, build: B, dep: { retour: '5.700.0' }, proprio: false, archivees: arch });
  dit(x.action === 'aucune' && x.raison === 'paquet-absent', 'R10 retour vers une version dont le zip n’est pas gardé ⇒ rien, dit', x);
  const t0 = Date.parse('2026-12-20T10:00:00Z');
  const dep = { tous: A, nouvelle: B, nouvelleDepuis: '2026-12-20T10:00:00Z', auto: true };
  dit(D(dep, { pannesNouvelle: 0, maintenant: t0 + 25 * 3600e3 }).tous === B, 'R11 automatique : 24 h sans panne ⇒ proposée à tous');
  dit(D(dep, { pannesNouvelle: null, maintenant: t0 + 25 * 3600e3 }).tous === A, 'R12 « pas su » (pannes pas lues) n’avance pas');
  dit(D(dep, { pannesNouvelle: 2, maintenant: t0 + 25 * 3600e3 }).tous === A, 'R13 une panne signalée n’avance pas');
  dit(D(dep, { pannesNouvelle: 0, maintenant: t0 + 23 * 3600e3 }).tous === A, 'R14 avant 24 h, rien');
  dit(D({ ...dep, auto: false }, { pannesNouvelle: 0, maintenant: t0 + 99 * 3600e3 }).tous === A, 'R15 par défaut (sur SON clic), rien d’automatique');
  const bon = { fonction: 'republication', version: A, type: 'champ-manquant', champ: 'item.price.amount', n: 3 };
  dit(Array.isArray(N({ pannes: [bon] })) && N({ pannes: [bon] })[0].n === 3, 'R16 un signal bien formé passe');
  const mauvais = [
    ['un e-mail dans le champ', { ...bon, champ: 'a@b.fr' }], ['un identifiant (4 chiffres)', { ...bon, champ: 'item.1234567' }],
    ['une clé en plus (titre)', { ...bon, titre: 'Nike Air' }], ['une version illisible', { ...bon, version: '5.x' }],
    ['un type inconnu', { ...bon, type: 'n-importe' }], ['une fonction-texte', { ...bon, fonction: 'Air Max 90 taille 42' }],
    ['un identifiant dans la fonction', { ...bon, fonction: 'item12345678' }], ['un nombre négatif', { ...bon, n: -1 }],
  ];
  for (const [nom, l] of mauvais) dit(N({ pannes: [bon, l] }) === null, `R17 refusé en entier : ${nom}`);
  dit(N({ pannes: Array(21).fill(bon) }) === null && N({ pannes: [] }) === null && N({ pannes: [bon], uid: 'x' }) === null, 'R18 plus de 20 signaux, aucun, ou une clé en plus au lot ⇒ refusé');
  const maint = Date.parse('2026-12-23T12:00:00Z');
  const gr = G([
    { heure: '2026-12-23T10:00:00Z', vendeur: 'a'.repeat(32), fonction: 'favoris', version: A, type: 'refus', champ: '', n: 4 },
    { heure: '2026-12-23T11:00:00Z', vendeur: 'b'.repeat(32), fonction: 'favoris', version: A, type: 'refus', champ: '', n: 1 },
    { heure: '2026-12-23T11:00:00Z', vendeur: 'a'.repeat(32), fonction: 'favoris', version: A, type: 'refus', champ: '', n: 2 },
    { heure: '2026-12-22T11:00:00Z', vendeur: 'a'.repeat(32), fonction: 'baisse', version: A, type: 'delai', champ: '', n: 9 },
    { heure: '2026-12-01T11:00:00Z', vendeur: 'c'.repeat(32), fonction: 'vieux', version: A, type: 'delai', champ: '', n: 9 },
  ], { maintenant: maint });
  dit(gr.length === 2 && gr[0].fonction === 'favoris' && gr[0].vendeurs === 2 && gr[0].n === 7 && !JSON.stringify(gr).includes('aaaa'), 'R19 groupées sur 7 jours, vendeurs comptés, empreinte jamais rendue', gr);
}

// ── S. LA ROUTE ──────────────────────────────────────────────────────────────────────────────────────────────────────
function fauxSupabase(o) {
  o.ecritures = 0; o.rpc = [];
  return async (url, opts = {}) => {
    const u = new URL(url); const q = decodeURIComponent(u.search); const meth = opts.method || 'GET';
    if (u.pathname === '/auth/v1/user') return Response.json({ id: o.moi, email: 'session@exemple.test' });
    if (u.pathname === '/rest/v1/vrm_reglages') return Response.json([]);
    if (u.pathname === '/rest/v1/app_data' && /vrm_ext_pilotage/.test(q + (opts.body || ''))) {
      if (meth === 'GET') { if (o.lectureKo) return new Response('ko', { status: 500 }); return Response.json(o.ligne ? [{ data: o.ligne }] : []); }
      if (o.ecritureKo) return new Response('ko', { status: 500 });
      o.ecritures++;
      const corps = JSON.parse(opts.body);
      if (meth === 'PATCH') {
        const rev = Number((/data->>rev=eq\.(\d+)/.exec(q) || [])[1]);
        if (o.concurrence > 0) { o.concurrence--; o.ligne = { ...o.ligne, rev: (o.ligne.rev || 0) + 1 }; return Response.json([]); }
        if (!o.ligne || Number(o.ligne.rev || 0) !== rev) return Response.json([]);
        o.ligne = corps.data; return Response.json([{ id: 'vrm_ext_pilotage' }]);
      }
      if (o.ligne) return Response.json([]);
      o.ligne = corps[0].data; o.ownerEcrit = corps[0].owner; return Response.json([{ id: 'vrm_ext_pilotage' }]);
    }
    if (u.pathname === '/rest/v1/rpc/vrm_ext_pannes_ajouter') {
      if (o.tableAbsente) return new Response('{"code":"PGRST202"}', { status: 404 });
      const b = JSON.parse(opts.body); o.rpc.push(b); return Response.json(b.p_lignes.length);
    }
    if (u.pathname === '/rest/v1/vrm_ext_pannes') {
      if (o.tableAbsente) return new Response('{"code":"42P01"}', { status: 404 });
      return Response.json(o.pannes || []);
    }
    return new Response('?', { status: 404 });
  };
}
async function appeler(handler, monde, { method = 'GET', query, body, env = {} }) {
  const avant = { fetch: globalThis.fetch, env: { ...process.env } };
  globalThis.fetch = monde;
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO, VRM_USAGE_SEL: 'sel-essai' }, env);
  if (!('VRM_CONFIG_CLE_PRIVEE' in env)) delete process.env.VRM_CONFIG_CLE_PRIVEE;
  const req = { method, query, body, headers: { authorization: 'Bearer banc.' + Buffer.from('{}').toString('base64url') + '.banc' } };
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; }, send(v) { this.body = v; return this; } };
  try { await handler(req, res); return { status: res.statusCode, body: res.body, headers: res.headers }; }
  finally { globalThis.fetch = avant.fetch; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}
async function partieS(handler, lib) {
  const o = { moi: PROPRIO, ligne: null };
  const M = fauxSupabase(o);
  const PUB = { mode: 'config-extension', quoi: 'pilotage' }, ADM = { mode: 'pilotage', quoi: 'extension' }, PAN = { mode: 'rapport-extension', quoi: 'panne' };
  const publique = async (env) => { lib.oublierPilotagePublic(); return appeler(handler, M, { query: PUB, env }); };
  let r = await publique();
  let ch = r.body && r.body.charge ? JSON.parse(r.body.charge) : null;
  dit(r.status === 200 && ch && ch.format === 1 && Object.keys(ch.coupures).length === 0 && ch.deploiement.tous === null && r.body.sig === null, 'S1 porte publique : rien de coupé, rien de posé, `sig: null` sans clé', r);
  dit(/s-maxage=60/.test(String(r.headers['Cache-Control'] || '')), 'S1b gardée 60 s au cache partagé (aucune donnée d’un vendeur)');
  o.moi = AUTRE;
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'couper', f: 'republier', raison: 'x' } });
  dit(r.status === 403 && o.ecritures === 0, 'S2 Administration : un autre compte ⇒ 403, rien d’écrit', r);
  o.moi = PROPRIO;
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'couper', f: 'republier', raison: 'Vinted a changé le\nformulaire' } });
  dit(r.status === 200 && o.ligne && o.ligne.coupures.republier && o.ligne.coupures.republier.raison === 'Vinted a changé le formulaire' && o.ownerEcrit === PROPRIO, 'S3 couper : écrit dans SA ligne, raison sur une ligne', r);
  dit(o.ligne.journal.length === 1 && o.ligne.journal[0].quoi === 'couper' && o.ligne.journal[0].f === 'republier' && !!o.ligne.journal[0].at, 'S4 la coupure est au journal (heure, fonction, raison)', o.ligne.journal);
  r = await publique();
  ch = JSON.parse(r.body.charge);
  dit(ch.coupures.republier && ch.coupures.republier.raison && ch.coupures.republier.depuis && !('journal' in ch), 'S5 la porte publique la dit (raison, heure), jamais le journal', ch);
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'couper', f: 'piratage', raison: '' } });
  dit(r.status === 400, 'S6 une fonction inconnue ⇒ 400', r);
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'retablir', f: 'republier' } });
  dit(r.status === 200 && !o.ligne.coupures.republier && o.ligne.journal.map((x) => x.quoi).join() === 'couper,retablir', 'S7 réversible : rétablie, et au journal', o.ligne);
  // Lecture ratée ⇒ rien d'écrit.
  const avantEcr = o.ecritures; o.lectureKo = true;
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'couper', f: 'favoris' } });
  dit(r.status === 503 && o.ecritures === avantEcr, 'S8 lecture ratée ⇒ 503 et RIEN d’écrit', r);
  r = await publique();
  dit(r.status === 503, 'S9 porte publique, lecture ratée ⇒ 503 (l’extension ne coupe rien)', r);
  o.lectureKo = false;
  // Comparer-et-échanger : une écriture concurrente ⇒ relu, puis écrit sur la bonne révision.
  o.concurrence = 1;
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'couper', f: 'favoris', raison: 'essai' } });
  dit(r.status === 200 && o.ligne.coupures.favoris, 'S10 comparer-et-échanger : une écriture concurrente ⇒ relu et réécrit', r);
  // Déploiement.
  await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'vue', build: '5.761.0' } });
  dit(o.ligne.deploiement.tous === '5.761.0', 'S11 la 1re visite arme le déploiement (la version de son app = celle de tous)', o.ligne.deploiement);
  await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'vue', build: '5.762.0' } });
  dit(o.ligne.deploiement.nouvelle === '5.762.0' && o.ligne.deploiement.tous === '5.761.0' && !!o.ligne.deploiement.nouvelleDepuis, 'S12 une nouvelle version : pour lui seul, l’heure notée', o.ligne.deploiement);
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.tous === '5.761.0', 'S13 la porte publique garde l’ancienne pour tous', ch.deploiement);
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'proposer-tous', v: '5.762.0' } });
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.tous === '5.762.0' && o.ligne.journal.some((x) => x.quoi === 'proposer-tous'), 'S14 « Proposer à tous » : la porte publique la dit, au journal', ch.deploiement);
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'revenir', v: '5.763.0' } });
  dit(r.status === 400, 'S15 « revenir » vers une version plus haute ⇒ 400', r);
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'revenir', v: '5.761.0' } });
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.retour === '5.761.0' && o.ligne.journal.some((x) => x.quoi === 'revenir'), 'S16 « Revenir » : la version d’avant proposée à tous, au journal', ch.deploiement);
  r = await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'fin-retour' } });
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.retour === null && o.ligne.journal.some((x) => x.quoi === 'fin-retour'), 'S17 réversible : fin du retour', ch.deploiement);
  // Automatique : 24 h, zéro panne LUE.
  await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'auto', on: true } });
  o.ligne.deploiement.nouvelle = '5.763.0'; o.ligne.deploiement.nouvelleDepuis = new Date(Date.now() - 25 * 3600e3).toISOString();
  o.pannes = [];
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.tous === '5.763.0', 'S18 automatique allumé, 24 h, aucune panne lue ⇒ proposée à tous', ch.deploiement);
  o.tableAbsente = true;
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.tous === '5.762.0', 'S19 pannes pas lisibles (070 absente) ⇒ pas d’avancée (« pas su »)', ch.deploiement);
  o.tableAbsente = false; o.pannes = [{ n: 1 }];
  r = await publique(); ch = JSON.parse(r.body.charge);
  dit(ch.deploiement.tous === '5.762.0', 'S20 une panne signalée sur la nouvelle ⇒ pas d’avancée', ch.deploiement);
  // Signature.
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  r = await publique({ VRM_CONFIG_CLE_PRIVEE: privateKey.export({ type: 'pkcs8', format: 'pem' }) });
  const verifie = r.body.sig && crypto.verify('sha256', Buffer.from(r.body.charge, 'utf8'), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(r.body.sig, 'base64'));
  dit(verifie === true && r.body.cle === 'c1', 'S21 avec la clé : signée (ECDSA), vérifiable par la clé publique', r.body);
  // La liste signée des fonctions coupées, champ FRÈRE de la configuration (format de l'extension 5.774, ext-solide §6).
  const CFG = { mode: 'config-extension' };
  const PEM = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const config = async (env) => { lib.oublierPilotagePublic(); return appeler(handler, M, { query: CFG, env }); };
  r = await config();
  dit(r.status === 503 && r.body.raison === 'cle_absente', 'K1 configuration sans clé ⇒ 503 cle_absente (comme avant)', r);
  r = await config({ VRM_CONFIG_CLE_PRIVEE: PEM });
  const cc = r.body && r.body.coupees ? JSON.parse(r.body.coupees.charge) : null;
  const ccOk = r.body && r.body.coupees && crypto.verify('sha256', Buffer.from(r.body.coupees.charge, 'utf8'), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(r.body.coupees.sig, 'base64'));
  const cfgCharge = r.body && r.body.charge ? JSON.parse(r.body.charge) : {};
  dit(r.status === 200 && ccOk === true && r.body.coupees.cle === 'c1' && cc.nom === 'vrm-ext-coupees' && cc.format === 1 && cc.f.join() === 'favoris'
    && cc.jusqua > Date.now() && cc.jusqua - cc.emise <= 72 * 3600e3 && cc.emise <= Date.now() + 600e3 && r.body.coupees.charge.length <= 4000,
    'K2 coupée ⇒ `coupees` signé à côté de la configuration (nom, codes, échéance ≤ 72 h), vérifiable', r.body && r.body.coupees);
  dit(!('coupees' in cfgCharge) && cfgCharge.nom === 'vrm-config-extension', 'K3 jamais dans `charge` (les versions publiées refusent une clé inconnue)', Object.keys(cfgCharge));
  dit(/s-maxage=60/.test(String(r.headers['Cache-Control'] || '')), 'K4 gardée 60 s au cache partagé');
  o.lectureKo = true;
  r = await config({ VRM_CONFIG_CLE_PRIVEE: PEM });
  dit(r.status === 503 && !(r.body && r.body.charge), 'K5 état pas lu ⇒ 503, JAMAIS la configuration sans `coupees` (« plus rien de coupé »)', r);
  o.lectureKo = false;
  await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'retablir', f: 'favoris' } });
  r = await config({ VRM_CONFIG_CLE_PRIVEE: PEM });
  dit(r.status === 200 && r.body.charge && !('coupees' in r.body), 'K6 rétablie ⇒ plus de `coupees` (l’extension ne coupe plus rien)', r.body && Object.keys(r.body));
  await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'couper', f: 'tout', raison: 'urgence' } });
  r = await config({ VRM_CONFIG_CLE_PRIVEE: PEM });
  dit(r.body.coupees && JSON.parse(r.body.coupees.charge).f.join() === 'tout', 'K7 « tout » (arrêt d’urgence) part tel quel', r.body.coupees);
  await appeler(handler, M, { method: 'POST', query: ADM, body: { quoi: 'retablir', f: 'tout' } });
  r = await appeler(handler, M, { method: 'POST', query: CFG });
  dit(r.status === 405, 'K8 configuration : GET seulement', r);
  const sansCle = lib.coupeesSignees({ coupures: { republier: { coupee: true, raison: 'x', at: new Date().toISOString() } } }, { cle: null });
  dit(sansCle === null, 'K9 sans clé, aucune liste (une liste non signée serait refusée : rien plutôt qu’un faux « coupé »)', sansCle);
  // Admin GET.
  o.pannes = [{ heure: new Date().toISOString(), vendeur: 'd'.repeat(32), fonction: 'favoris', version: '5.762.0', type: 'refus', champ: '', n: 2 }];
  r = await appeler(handler, M, { query: ADM });
  dit(r.status === 200 && r.body.pannes.etat === 'lu' && r.body.pannes.groupes[0].vendeurs === 1 && !JSON.stringify(r.body).includes('dddd'), 'S22 l’Administration lit les pannes groupées, sans empreinte', r.body && r.body.pannes);
  o.tableAbsente = true;
  r = await appeler(handler, M, { query: ADM });
  dit(r.status === 200 && r.body.pannes.etat === 'migration-070', 'S23 070 absente : l’Administration le dit, le reste est lu', r.body && r.body.pannes);
  // Pannes.
  const bon = { fonction: 'republication', version: '5.762.0', type: 'champ-manquant', champ: 'item.price', n: 1 };
  o.tableAbsente = false; o.moi = AUTRE; lib.oublierPlafondsPannes();
  r = await appeler(handler, M, { method: 'POST', query: PAN, body: { pannes: [{ ...bon, champ: 'jean@exemple.fr' }] } });
  dit(r.status === 400 && o.rpc.length === 0, 'S24 signal mal formé ⇒ 400, rien envoyé à la base', r);
  r = await appeler(handler, M, { method: 'POST', query: PAN, body: { pannes: [bon] } });
  const envoi = JSON.stringify(o.rpc[0] || {});
  dit(r.status === 200 && /^[0-9a-f]{32}$/.test(o.rpc[0] && o.rpc[0].p_vendeur) && !envoi.includes(AUTRE) && !envoi.includes(AUTRE.replace(/-/g, '')), 'S25 rangé sous une EMPREINTE (jamais l’identifiant du vendeur)', envoi);
  let dernier = null;
  for (let k = 0; k < 2; k++) dernier = await appeler(handler, M, { method: 'POST', query: PAN, body: { pannes: Array(15).fill(bon) } });
  dit(dernier.status === 429, 'S26 plafond : plus de 30 signaux par vendeur et par heure ⇒ 429', dernier);
  o.tableAbsente = true; lib.oublierPlafondsPannes();
  r = await appeler(handler, M, { method: 'POST', query: PAN, body: { pannes: [bon] } });
  dit(r.status === 503 && r.body.raison === 'migration-070' && r.body.disponible === false, 'S27 migration 070 pas appliquée ⇒ 503 propre « pas disponible »', r);
  r = await appeler(handler, M, { method: 'GET', query: PAN });
  dit(r.status === 405, 'S28 pannes : POST seulement', r);
}

// ── P. LA MIGRATION ──────────────────────────────────────────────────────────────────────────────────────────────────
function partieP(sql) {
  let pg;
  try { pg = require(path.join(__dirname, '_pg-jetable.cjs')).demarrer('vrm-070-'); } catch (e) { dit(false, 'P0 PostgreSQL jetable démarré', e.message); return; }
  try {
    pg.Q('create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;');
    dit(pg.run(sql).ok, 'P1 la 070 s’applique', pg.run(sql).err);
    dit(pg.run(sql).ok, 'P2 rejouable');
    const lot = (n, extra = {}) => JSON.stringify(Array.from({ length: n }, (_, k) => ({ fonction: 'f' + String.fromCharCode(97 + (k % 26)) + (k >= 26 ? 'z' : ''), version: '5.762.0', type: 'refus', champ: '', n: 1, ...extra })));
    const v = 'e'.repeat(32);
    const pris1 = pg.Q(`set role service_role; select public.vrm_ext_pannes_ajouter('${v}', '${lot(20)}'::jsonb);`);
    const pris2 = pg.Q(`set role service_role; select public.vrm_ext_pannes_ajouter('${v}', '${lot(20).replace(/5\.762\.0/g, '5.763.0')}'::jsonb);`);
    const total = pg.Q(`select count(*) from public.vrm_ext_pannes where vendeur = '${v}'`);
    dit(pris1 === '20' && pris2 === '10' && total === '30', 'P3 plafond tenu par la base : 30 lignes par vendeur et par heure', `${pris1} ${pris2} ${total}`);
    const mal = pg.run(`set role service_role; select public.vrm_ext_pannes_ajouter('${'f'.repeat(32)}', '[{"fonction":"ok","version":"5.762.0","type":"refus","champ":""},{"fonction":"ok","version":"5.762.0","type":"refus","champ":"item.12345"}]'::jsonb);`);
    const apres = pg.Q(`select count(*) from public.vrm_ext_pannes where vendeur = '${'f'.repeat(32)}'`);
    dit(!mal.ok && apres === '0', 'P4 une ligne mal formée (identifiant) ⇒ tout le lot refusé, rien rangé', mal.err.slice(0, 200));
    for (const role of ['anon', 'authenticated']) {
      const a = pg.run(`set role ${role}; select count(*) from public.vrm_ext_pannes;`);
      const b = pg.run(`set role ${role}; select public.vrm_ext_pannes_ajouter('${v}', '[]'::jsonb);`);
      dit(!a.ok && !b.ok, `P5 fermée à ${role} (ni lecture, ni fonction)`, a.out + b.out);
    }
    dit(pg.Q("select relrowsecurity::text from pg_class where relname = 'vrm_ext_pannes'") === 'true' && pg.Q("select count(*) from pg_policies where tablename = 'vrm_ext_pannes'") === '0', 'P6 RLS activée, aucune politique');
    pg.Q(`insert into public.vrm_ext_pannes (heure, vendeur, fonction, version, type) values (now() - interval '40 days', '${'a'.repeat(32)}', 'vieux', '5.1.0', 'autre')`);
    pg.Q(`set role service_role; select public.vrm_ext_pannes_ajouter('${'b'.repeat(32)}', '${lot(1)}'::jsonb);`);
    dit(pg.Q("select count(*) from public.vrm_ext_pannes where fonction = 'vieux'") === '0', 'P7 conservation : 30 jours (purgé à l’envoi)');
  } finally { pg.arreter(); }
}

async function verifier({ regle, lib, handler, sql }) {
  partieR(regle);
  if (handler) await partieS(handler, lib);
  if (sql) partieP(sql);
}

// ── LES MUTATIONS : chacune réaffaiblit la règle ; l'audit DOIT devenir rouge ────────────────────────────────────────────
const MUTATIONS = [
  ['retour installé reproposé (boucle)', 'src/extension/pilotageRegle.js', "if (c === 0) return { action: 'aucune', version: retour, raison: 'retour-installe' };", ''],
  ['« pas su » vaut zéro panne', 'src/extension/pilotageRegle.js', '&& pannesNouvelle === 0', '&& !pannesNouvelle'],
  ['un client reçoit la version du propriétaire', 'src/extension/pilotageRegle.js', 'const cible = proprio ? b :', 'const cible = true ? b :'],
  ['un identifiant passe dans un champ', 'src/extension/pilotageRegle.js', "const sansIdentifiant = (s) => !/\\d{4,}/.test(s) && !/@/.test(s);", 'const sansIdentifiant = (s) => true;'],
  ['lecture ratée ⇒ écrit quand même', 'api/_lib/pilotage-extension.js', "if (ligne === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };   // lecture ratée : rien d'écrit", ''],
  ['plus de propriétaire', 'api/_lib/pilotage-extension.js', 'if (!proprio || proprio !== moi)', 'if (!proprio)'],
  ['l’uid au lieu de l’empreinte', 'api/_lib/pilotage-extension.js', 'p_vendeur: emp,', "p_vendeur: String(utilisateur.id).replace(/-/g, ''),"],
  ['état pas lu ⇒ configuration sans coupees', 'api/_lib/pilotage-extension.js', "  if (ligne === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };\n  const coupees = coupeesSignees(", "  const coupees = coupeesSignees("],
  ['coupees non signée servie', 'api/_lib/pilotage-extension.js', "if (!f.length || !cle) return null;", "if (!f.length) return null; if (!cle) return { cle: null, charge: '{}', sig: null };"],
  ['plafond SQL retiré', 'supabase/migrations/070-pannes-extension.sql', 'exit when deja + pris >= 30;', ''],
];

(async () => {
  const imp = (f) => import(path.join(R, f) + '?t=' + Date.now());
  const regle = await import(path.join(R, 'src/extension/pilotageRegle.js'));
  const lib = await import(path.join(R, 'api/_lib/pilotage-extension.js'));
  const { default: handler } = await import(path.join(R, 'api/compte.js'));
  const sql = fs.readFileSync(path.join(R, 'supabase/migrations/070-pannes-extension.sql'), 'utf8');
  await verifier({ regle, lib, handler, sql });
  const base = echecs;
  console.log(`\n${base ? '❌' : '✅'} audit-ext-pilotage : ${base} échec(s)`);
  if (!process.argv.includes('--prouve')) process.exit(base ? 1 : 0);
  // Témoin : le routeur des mutations, SANS mutation, doit être vert (sinon une mutation serait rouge pour rien).
  {
    echecs = 0; process.env.AUDIT_MUET = '1';
    const lf = path.join(R, 'api/_lib/.mut-lib.js'); fs.writeFileSync(lf, fs.readFileSync(path.join(R, 'api/_lib/pilotage-extension.js'), 'utf8'));
    try { const lm = await import(lf + '?t=' + Date.now()); await partieS(routeur(lm), lm); } catch (e) { echecs++; }
    finally { try { fs.unlinkSync(lf); } catch (_) {} delete process.env.AUDIT_MUET; }
    console.log(echecs ? `❌ témoin des mutations : ${echecs} échec(s) sans mutation — les mutations ne prouvent rien` : '✅ témoin des mutations : vert sans mutation');
    if (echecs) process.exit(1);
  }
  let rouges = 0;
  for (const [nom, fichier, de, vers] of MUTATIONS) {
    const src = fs.readFileSync(path.join(R, fichier), 'utf8');
    if (!src.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); continue; }
    const mute = src.replace(de, vers);
    echecs = 0; process.env.AUDIT_MUET = '1';
    const tmp = [];
    try {
      if (fichier.endsWith('.sql')) { partieP(mute); }
      else if (fichier.startsWith('src/')) {
        const f = path.join(R, 'src/extension/.mut-regle.js'); fs.writeFileSync(f, mute); tmp.push(f);
        const rm = await import(f + '?t=' + Date.now());
        partieR(rm);
        const lf = path.join(R, 'api/_lib/.mut-lib.js'); fs.writeFileSync(lf, fs.readFileSync(path.join(R, 'api/_lib/pilotage-extension.js'), 'utf8').replace('../../src/extension/pilotageRegle.js', '../../src/extension/.mut-regle.js')); tmp.push(lf);
        const lm = await import(lf + '?t=' + Date.now());
        await partieS(routeur(lm), lm);
      } else {
        const lf = path.join(R, 'api/_lib/.mut-lib.js'); fs.writeFileSync(lf, mute); tmp.push(lf);
        const lm = await import(lf + '?t=' + Date.now());
        await partieS(routeur(lm), lm);
      }
    } catch (e) { echecs++; }
    finally { for (const f of tmp) try { fs.unlinkSync(f); } catch (_) {} delete process.env.AUDIT_MUET; }
    const rouge = echecs > 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (' + echecs + ')' : 'encore vert'}`);
  }
  console.log(`\n${rouges === MUTATIONS.length ? '✅' : '❌'} ${rouges}/${MUTATIONS.length} mutations rouges`);
  process.exit(!base && rouges === MUTATIONS.length ? 0 : 1);
  void imp;
})();

// Pour une mutation de la bibliothèque : le même aiguillage que api/compte.js, sur la bibliothèque mutée.
function routeur(lm) {
  return async (req, res) => {
    const q = req.query || {};
    const repondre = (c, b) => res.status(c).json(b);
    const u = { id: (await (await globalThis.fetch('https://lgonxzrzjcqthjtbdpzo.supabase.co/auth/v1/user')).json()).id };
    if (q.mode === 'config-extension' && q.quoi === 'pilotage') { const r = await lm.routePilotagePublic(); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60'); return repondre(r.code, r.corps); }
    if (q.mode === 'config-extension') { if (req.method !== 'GET') return repondre(405, {}); const r = await lm.routeConfigAvecCoupees(); res.setHeader('Cache-Control', r.code === 200 ? 'public, max-age=0, s-maxage=60' : 'no-store'); return repondre(r.code, r.corps); }
    if (q.mode === 'pilotage') { const r = await lm.routePilotageAdmin({ utilisateur: u, methode: req.method, corps: req.body }); return repondre(r.code, r.corps); }
    if (q.mode === 'rapport-extension') { if (req.method !== 'POST') return repondre(405, {}); const r = await lm.recevoirPannes({ utilisateur: u, corps: req.body }); return repondre(r.code, r.corps); }
    return repondre(404, {});
  };
}
