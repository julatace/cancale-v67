#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  audit-commande-distance — « À DISTANCE » À 9,99 €, PAS AU GRATUIT (23 déc., décision de Julien par le coordinateur)
//  Les routes EXÉCUTÉES (api/_lib/lignes-geste.js), faux serveur en mémoire, aucune base ni clé réelle :
//   D1 Extension (9,99 €) : une commande `cmd_dist_*` valide (règle commune src/aDistance.js) est rangée, au nom du vendeur
//      de la session, SANS écraser une ligne existante (`ignore-duplicates`) ;
//   D2 Gratuit : 403 DIT avec la phrase de l'offre, rien d'écrit ;
//   D3 refusées : un autre vendeur (`pour`), une empreinte qui ne correspond plus, une commande déjà prise, un site hors de
//      l'offre, une forme non permise ; D4 le compte Vinted de la commande au-delà des places de l'offre : refusée ;
//   E1 `mode=commande-etat` : attente → pris fait en COMPARER-ET-ÉCHANGER (filtre `data->>etat=eq.attente`, owner) ;
//   E2 la ligne a changé entre-temps (autre état, ou un autre l'a prise) : `ecrit: false`, rien d'écrasé ;
//   E3 un champ déposé changé (arguments, compte, empreinte…) : 400 ; un passage hors de la file (attente → fait,
//      fait → …) : 400 ; la ligne d'un autre vendeur : 403 ; absente : 404 ;
//   E4 Gratuit : 403 avec la phrase ; une offre qui écrit elle-même (19,99) : 409 ; lecture ratée : 503, rien d'écrit.
//  `--prouve` : chaque garde retirée dans une copie ⇒ ROUGE. Sur le code d'avant (sans la famille ni la route) ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.join(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE || RACINE_DEPOT;

const MUTATIONS = [
  ['commande non revérifiée', 'api/_lib/lignes-geste.js', "    else if (fam === 'commande') { if (commandeRefus(l.data, owner, offre === undefined ? plan : offre)) raison = 'commande'; }\n", ''],
  ['commande d’un autre vendeur', 'api/_lib/lignes-geste.js', "  if (!owner || String(data.pour || '') !== String(owner)) return 'proprietaire';\n", ''],
  ['commande déjà prise acceptée', 'api/_lib/lignes-geste.js', "  if (data.etat !== 'attente' || data.prisLe != null || data.finiLe != null) return 'etat';\n", ''],
  ['site hors offre accepté', 'api/_lib/lignes-geste.js', "  if (!plateformeDansOffre(offre == null ? null : offre, data.site)) return 'plateforme';\n", ''],
  ['commande qui écrase', 'api/_lib/lignes-geste.js', "    if (ok && cmds.length) ok = await ecrire(cmds, true);", "    if (ok && cmds.length) ok = await ecrire(cmds, false);"],
  ['Gratuit ouvert', 'api/_lib/gratuits-legers.js', "'favoris-reglages', 'presence', 'vente', 'bordereau']),", "'favoris-reglages', 'presence', 'vente', 'bordereau', 'commande']),"],
  ['Gratuit sans phrase', 'api/_lib/lignes-geste.js', "return repondre(403, { ok: false, raison: 'offre', phrase: PHRASE_OFFRE_DISTANCE, refusees: d.refusees });", "return repondre(200, { ok: true, acceptees: [], refusees: d.refusees });"],
  ['place du compte ignorée', 'api/_lib/lignes-geste.js', "    const compteDe = (id) => compteDeLigneData(id, dataDe.get(id));", "    const compteDe = (id) => compteDeLigne(id);"],
  ['échange sans condition', 'api/_lib/lignes-geste.js', "&data->>etat=eq.${encodeURIComponent(deL)}&select=id`", "&select=id`"],
  ['état relu ignoré', 'api/_lib/lignes-geste.js', "  if (actuelle.etat !== de) return { ok: true, status: 200, ecrit: false, raison: 'change' };\n", ''],
  ['champs déposés modifiables', 'api/_lib/lignes-geste.js', "  for (const k of CHAMPS_FIGES) if (stable(actuelle[k]) !== stable(data[k])) return { ok: false, status: 400, raison: 'fige:' + k };\n", ''],
  ['passage libre', 'api/_lib/lignes-geste.js', "  if (!PASSAGES_COMMANDE[de].includes(String(data.etat || ''))) return { ok: false, status: 400, raison: 'passage' };\n", ''],
  ['ligne d’un autre vendeur', 'api/_lib/lignes-geste.js', "  if (String(actuelle.pour || '') !== String(owner) || adistCommande(actuelle).refus) return { ok: false, status: 403, raison: 'proprietaire' };\n", ''],
  ['état : Gratuit ouvert', 'api/_lib/lignes-geste.js', "  if (!famillePermise(plan, 'commande', data)) return { ok: false, status: 403, raison: 'offre', phrase: PHRASE_OFFRE_DISTANCE };\n", ''],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cmd-dist-'));
    for (const x of ['api', 'scripts', 'src']) fs.cpSync(path.join(RACINE_DEPOT, x), path.join(d, x), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(d, 'package.json'));
    const p = path.join(d, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-commande-distance.cjs')], { env: { ...process.env, AUDIT_RACINE: d }, stdio: 'pipe', timeout: 120000 }); } catch (_) { rouge = true; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'vert'}`);
    if (rouge) attrapees++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(attrapees === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 400))); };
const MOI = '11111111-2222-4333-8444-555555555555';
const AUTRE = '99999999-2222-4333-8444-555555555555';

(async () => {
  let L, A;
  try {
    L = await import('file://' + path.join(RACINE, 'api', '_lib', 'lignes-geste.js'));
    A = await import('file://' + path.join(RACINE, 'src', 'aDistance.js'));
  } catch (e) { dit(false, 'les modules se chargent', e && e.message); process.exit(1); }
  process.env.SUPABASE_SERVICE_KEY = 'cle-de-banc';
  // Une commande À LA FORME RÉELLE, fabriquée par la fonction de l'app (identifiants inventés).
  const T = Date.now();
  const cmd = (o = {}) => A.nouvelleCommandeDistance(Object.assign({ geste: 'favoris', site: 'vinted', compte: '123', args: { ids: [] }, owner: MOI, confirme: true, maintenant: T, alea: 'banc0001' }, o));
  const C = cmd();
  dit(!!C && /^cmd_dist_/.test(C.id) && C.data.etat === 'attente', 'la commande du banc est une vraie commande de l’app', JSON.stringify(C));
  const deposer = async ({ plan = 'extension', lignes, places = [], plateforme } = {}) => {
    const ecrits = []; let code = 0, rendu = null;
    const res = { status(c) { code = c; return this; }, json(j) { rendu = j; return this; }, setHeader() {} };
    await L.routeLignesGeste({ headers: {} }, res, { lignes }, {
      utilisateurDe: async () => ({ id: MOI }), accesDe: async () => ({ obligatoire: true, proprietaire: false }),
      planDe: async () => Object.assign({ plan }, plateforme ? { plateforme } : {}),
      ecrire: async (l, sansEcraser) => { ecrits.push(...l.map((x) => Object.assign({ sansEcraser: !!sansEcraser }, x))); return true; },
      lireFenetre: async () => undefined, compterEcritures: async () => undefined,
      placeLue: async (o, pf, c, max) => { const i = places.indexOf(c); if (i >= 0) return i + 1 <= max ? i + 1 : -1; return places.length >= max ? -1 : 0; },
    });
    return { code, rendu, ecrits };
  };
  // D1
  {
    const r = await deposer({ lignes: [{ id: C.id, data: C.data, owner: AUTRE }] });
    const e = r.ecrits[0];
    dit(r.code === 200 && r.rendu && r.rendu.acceptees && r.rendu.acceptees.includes(C.id) && e && e.id === C.id && e.owner === MOI, 'D1 9,99 € : la commande est rangée, au nom du vendeur de la session', JSON.stringify(r));
    dit(e && e.sansEcraser === true, 'D1 … sans jamais écraser une ligne existante (ignore-duplicates)', JSON.stringify(e));
    const r2 = await deposer({ lignes: [{ id: C.id, data: C.data }, { id: 'coffre_123_456', data: { v: 1 } }] });
    dit(r2.ecrits.find((x) => x.id === 'coffre_123_456' && x.sansEcraser === false) && r2.ecrits.find((x) => x.id === C.id && x.sansEcraser === true), 'D1 les autres lignes gardent leur écriture (fusion), la commande la sienne', JSON.stringify(r2.ecrits));
  }
  // D2
  {
    const r = await deposer({ plan: 'gratuit', lignes: [{ id: C.id, data: C.data }] });
    dit(r.code === 403 && r.rendu && r.rendu.raison === 'offre' && /9,99/.test(r.rendu.phrase || '') && !r.ecrits.length, 'D2 Gratuit : 403 dit, avec la phrase de l’offre, rien d’écrit', JSON.stringify(r));
  }
  // D3
  {
    const autreVendeur = cmd({ owner: AUTRE });
    const empreinte = JSON.parse(JSON.stringify(C)); empreinte.data.args = { ids: ['n1'] };
    const prise = JSON.parse(JSON.stringify(C)); prise.data.etat = 'pris'; prise.data.prisLe = T;
    const lbc = cmd({ geste: 'pause', site: 'leboncoin', compte: 'abc123', args: { id: '3290000104' } });
    const cas = [['un autre vendeur', autreVendeur], ['une empreinte qui ne correspond plus', empreinte], ['une commande déjà prise', prise], ['un site hors de l’offre (Leboncoin à 9,99 € Vinted)', lbc],
      ['une forme non permise', { id: 'cmd_dist_banc0000zz', data: { v: 1, geste: 'tout', site: 'vinted', compte: '123', pour: MOI, etat: 'attente' } }]];
    for (const [nom, x] of cas) {
      if (!x) { dit(false, `D3 ${nom} : commande fabriquée`); continue; }
      const r = await deposer({ lignes: [{ id: x.id, data: x.data }] });
      dit(r.code === 200 && !r.ecrits.length && r.rendu.refusees.includes(x.id), `D3 ${nom} : refusée, rien d’écrit`, JSON.stringify(r));
    }
  }
  // D4
  {
    const r = await deposer({ lignes: [{ id: C.id, data: C.data }], places: ['1', '2', '3', '4', '5'] });
    dit(!r.ecrits.length && r.rendu && r.rendu.refusees.includes(C.id), 'D4 le compte de la commande au-delà des places de l’offre : refusée', JSON.stringify(r));
  }
  // E — la prise et l'issue
  const etat = async ({ plan = 'extension', id = C.id, de = 'attente', data, actuelle = C.data, lireKo = false, echange = true, sansDeps = false } = {}) => {
    let code = 0, rendu = null; const echanges = [], urls = [];
    const res = { status(c) { code = c; return this; }, json(j) { rendu = j; return this; }, setHeader() {} };
    const deps = { utilisateurDe: async () => ({ id: MOI }), accesDe: async () => ({ obligatoire: true, proprietaire: false }), planDe: async () => ({ plan }) };
    let fetch0;
    if (sansDeps) {
      fetch0 = globalThis.fetch;
      globalThis.fetch = async (u, o = {}) => { urls.push({ u: String(u), m: o.method || 'GET', corps: o.body || null }); if ((o.method || 'GET') === 'GET') return { ok: true, status: 200, json: async () => (actuelle ? [{ data: actuelle }] : []) }; return { ok: true, status: 200, json: async () => (echange ? [{ id }] : []) }; };
    } else {
      deps.lire = async () => (lireKo ? undefined : actuelle ? JSON.parse(JSON.stringify(actuelle)) : null);
      deps.echanger = async (o, i, d, dd) => { echanges.push({ o, i, d, dd }); return echange; };
    }
    try { await L.routeCommandeEtat({ headers: {} }, res, { id, de, data }, deps); } finally { if (fetch0) globalThis.fetch = fetch0; }
    return { code, rendu, echanges, urls };
  };
  const pris = Object.assign({}, C.data, { etat: 'pris', prisLe: T + 1000, appareil: 'abc' });
  {
    const r = await etat({ data: pris });
    dit(r.code === 200 && r.rendu.ecrit === true && r.echanges.length === 1 && r.echanges[0].d === 'attente' && r.echanges[0].o === MOI, 'E1 attente → pris : écrit en comparer-et-échanger (état d’avant, vendeur de la session)', JSON.stringify(r));
    const r2 = await etat({ data: pris, sansDeps: true });
    const patch = r2.urls.find((x) => x.m === 'PATCH');
    dit(r2.code === 200 && patch && /data->>etat=eq\.attente/.test(patch.u) && new RegExp('owner=eq\\.' + MOI).test(patch.u) && /id=eq\.cmd_dist_/.test(patch.u), 'E1 la vraie écriture filtre sur l’état d’avant ET le vendeur (PATCH conditionnel)', JSON.stringify(r2.urls));
    const r3 = await etat({ data: pris, sansDeps: true, echange: false });
    dit(r3.code === 200 && r3.rendu.ecrit === false, 'E2 un autre l’a prise entre-temps (aucune ligne réécrite) : ecrit false', JSON.stringify(r3.rendu));
    const r4 = await etat({ data: pris, actuelle: Object.assign({}, C.data, { etat: 'pris' }) });
    dit(r4.code === 200 && r4.rendu.ecrit === false && !r4.echanges.length, 'E2 la ligne n’est plus « en attente » : rien d’écrasé', JSON.stringify(r4));
    const fait = Object.assign({}, pris, { etat: 'fait', finiLe: T + 5000 });
    const r5 = await etat({ de: 'pris', data: fait, actuelle: pris });
    dit(r5.code === 200 && r5.rendu.ecrit === true, 'E1 pris → fait : l’issue est écrite', JSON.stringify(r5.rendu));
  }
  {
    for (const [nom, champ, v] of [['arguments', 'args', { ids: ['n9'] }], ['compte', 'compte', '999'], ['empreinte', 'empreinte', '0000000000000000'], ['vendeur', 'pour', AUTRE]]) {
      const r = await etat({ data: Object.assign({}, pris, { [champ]: v }) });
      dit(r.code === 400 && !r.echanges.length, `E3 ${nom} changé : 400, rien d’écrit`, JSON.stringify(r));
    }
    const r1 = await etat({ data: Object.assign({}, C.data, { etat: 'fait' }) });
    dit(r1.code === 400 && !r1.echanges.length, 'E3 attente → fait (sans prise) : 400', JSON.stringify(r1));
    const finie = Object.assign({}, C.data, { etat: 'fait' });
    const r2 = await etat({ de: 'fait', data: Object.assign({}, finie, { etat: 'attente' }), actuelle: finie });
    dit(r2.code === 400 && !r2.echanges.length, 'E3 depuis une issue (fait → attente) : 400', JSON.stringify(r2));
    const r3 = await etat({ data: pris, actuelle: Object.assign({}, cmd({ owner: AUTRE }).data) });
    dit(r3.code === 403 && !r3.echanges.length, 'E3 la ligne d’un autre vendeur : 403', JSON.stringify(r3));
    const r4 = await etat({ data: pris, actuelle: null });
    dit(r4.code === 404 && !r4.echanges.length, 'E3 absente : 404', JSON.stringify(r4));
  }
  {
    const r1 = await etat({ plan: 'gratuit', data: pris });
    dit(r1.code === 403 && r1.rendu.raison === 'offre' && /9,99/.test(r1.rendu.phrase || '') && !r1.echanges.length, 'E4 Gratuit : 403 avec la phrase de l’offre', JSON.stringify(r1));
    const r2 = await etat({ plan: 'pro', data: pris });
    dit(r2.code === 409 && !r2.echanges.length, 'E4 19,99 € (écrit lui-même) : 409', JSON.stringify(r2));
    const r3 = await etat({ data: pris, lireKo: true });
    dit(r3.code === 503 && !r3.echanges.length, 'E4 lecture ratée : 503, rien d’écrit', JSON.stringify(r3));
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-commande-distance : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc en erreur : ' + (e && e.stack || e)); process.exit(1); });
