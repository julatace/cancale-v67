#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════
//  audit-ext-autonome — TOUT COMMANDER DEPUIS LE PANNEAU, SANS L'APP (23 déc., ext-autonome)
// ════════════════════════════════════════════════════════════════════════════════
//  Julien (23 déc.) : « je veux une extension qui marche parfaitement, limite indépendamment de l'application… que depuis
//  l'extension on puisse tout commander ». Exécute le VRAI background.js (scripts/_fond-vm.cjs) et lit le vrai panneau :
//   P. LES PLACES des comptes Vinted (feuille des offres) : la MÊME règle que l'app (src/abonnement/places.js, comparée
//      sur les mêmes réponses) ; « pas su » ⇒ aucune ligne (aucun bouton) ; libérer : sans SA confirmation rien ne part,
//      un identifiant mal formé ⇒ rien ne part, confirmé ⇒ POST mode=liberer-place { compte } au nom de SA session, puis
//      l'offre est RELUE ; une réponse illisible ⇒ « ko », jamais « fait » ;
//   M. LE PRIX MINI des favoris : « Fixer » ouvre la feuille du panneau (plus aucun lien vers l'app), et l'enregistrement
//      passe par `prixMiniCarte` « poser », confirmé ;
//   T. les textes ajoutés existent dans les 5 langues et le panneau les emploie.
//  --prouve : chaque garde affaiblie dans une copie de l'extension ⇒ au moins un rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const EXT0 = path.join(R, 'vinted-sync-extension');
const EXT = (() => { const i = process.argv.indexOf('--ext'); return i > 0 ? path.resolve(process.argv[i + 1]) : EXT0; })();
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');

const MUTATIONS = {
  'liberer-sans-confirme': ['background.js', "  if (msg.confirme !== true) return { ok: false, code: 'confirme' };\n  const r = await routeCompteVrm('liberer-place'", "  const r = await routeCompteVrm('liberer-place'"],
  'liberer-uid-libre': ['background.js', "  if (!UID_PLACE.test(compte)) return { ok: false, code: 'forme' };\n", ''],
  'liberer-pas-relu': ['background.js', "  if (i.issue !== 'ko') { await oublierOffrePanneau(); await offrePanneau({ frais: true }).catch(() => null); }\n", ''],
  'liberer-ko-dit-fait': ['background.js', "  return { ok: i.issue === 'ok', issue: i.issue,", "  return { ok: true, issue: i.issue,"],
  'places-pas-su-boutons': ['background.js', "  if (!Array.isArray(c.places) || !Array.isArray(c.gelees)) return null;\n  const noms", "  const noms"],
  'places-hors-lecture': ['background.js', "places: await placesDe(j),", ''],
  'liberer-non-branche': ['background.js', "  if (quoi === 'liberer') return libererPlaceExt(msg);\n", ''],
  'panneau-sans-confirmation': ['vrm-badge.js', "envoiOffres8({ quoi: 'liberer', compte, confirme: true }", "envoiOffres8({ quoi: 'liberer', compte }"],
  'mini-lien-app': ['vrm-badge.js', "fixerMini(n)", "fixerMiniApp(n)"],
  'mini-sans-confirme': ['vrm-badge.js', "envoyer6({ action: 'prixMiniCarte', quoi: 'poser', articles: rep, confirme: true }", "envoyer6({ action: 'prixMiniCarte', quoi: 'poser', articles: rep }"],
  'texte-manquant': ['vrm-ui.js', '    pl_conf_titre: {', '    pl_conf_titre_x: {'],
};
if (process.argv.includes('--prouve')) {
  const dir0 = fs.mkdtempSync(path.join(os.tmpdir(), 'autonome-'));
  let rouges = 0, n = 0;
  for (const [nom, [fichier, a, b]] of Object.entries(MUTATIONS)) {
    n++;
    const src = fs.readFileSync(path.join(EXT0, fichier), 'utf8');
    if (!src.includes(a)) { console.log(`❌ ${nom} : motif introuvable dans ${fichier}`); continue; }
    const dir = path.join(dir0, nom); fs.mkdirSync(dir);
    for (const f of fs.readdirSync(EXT0)) if (f !== fichier) fs.symlinkSync(path.join(EXT0, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, fichier), src.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--ext', dir], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 140) : ''}`);
  }
  fs.rmSync(dir0, { recursive: true, force: true });
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const { faireFond } = require('./_fond-vm.cjs');
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
// La forme RÉELLE de GET /api/compte?mode=abonnement, réduite à ce que lit l'extension (identifiants inventés).
const abonnement = (comptesVinted) => ({ ok: true, plan: 'extension', actif: true, statut: 'active', peutGerer: true, configure: true, mentionsCompletes: true, prixConforme: true,
  droits: { plateformes: ['vinted'], kops: false }, quotas: null, limites: {}, offres: {}, ...(comptesVinted === undefined ? {} : { comptesVinted }) });
const CV_LU = { plafond: 5, places: [{ compte: '900001', rang: 1 }, { compte: '900002', rang: 2 }, { compte: 'pas-un-id', rang: 3 }], gelees: [{ rang: 3, jusqua: '2027-01-20T00:00:00.000Z' }, { rang: 4, jusqua: 'jamais' }] };
const COMPTES = [{ vinted_user_id: '900001', login: 'compte_un' }, { vinted_user_id: '900002', login: '' }];

function fauxVrm(etat) {
  return async (e) => {
    if (e.mode === 'abonnement') { etat.lectures = (etat.lectures || 0) + 1; return { status: 200, body: abonnement(etat.cv) }; }
    if (e.mode === 'liberer-place') { etat.liberer = (etat.liberer || []).concat([e.corps]); return etat.reponse || { status: 200, body: { ok: true, rang: 2, libreLe: '2027-01-22T00:00:00.000Z' } }; }
    return null;
  };
}

(async () => {
  const src = path.join(EXT, 'background.js');
  const { lignesPlaces, issueLiberation } = await import(path.join(R, 'src', 'abonnement', 'places.js'));
  // ── P. LES PLACES ─────────────────────────────────────────────────────────────────────
  {
    const etat = { cv: CV_LU };
    const f = faireFond({ src, connecte: '900001', comptes: COMPTES, vrm: fauxVrm(etat) });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'lire' }, ONGLET);
    const app = lignesPlaces(abonnement(CV_LU), COMPTES);
    const p = r && r.places;
    dit(!!p && !!app && JSON.stringify({ places: p.places, gelees: p.gelees }) === JSON.stringify(app) && p.plafond === 5 && app.places.length === 2 && app.gelees.length === 1,
      'P1 les places se lisent avec la lecture des offres, MÊME règle que l’app (noms connus, identifiant mal formé et date illisible écartés)', JSON.stringify({ p, app }));
    for (const [nom, cv, attendu] of [['pas su (places absentes)', { plafond: 5 }, null], ['sans limite', undefined, undefined], ['plafond illisible', { plafond: 'x', places: [], gelees: [] }, undefined]]) {
      const f2 = faireFond({ src, connecte: '900001', comptes: COMPTES, vrm: fauxVrm({ cv }) });
      const r2 = await f2.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'lire' }, ONGLET);
      const app2 = lignesPlaces(abonnement(cv), COMPTES);
      dit(r2 && r2.ok && app2 === attendu && (attendu === null ? r2.places === null : r2.places === undefined), `P2 ${nom} : ${attendu === null ? 'null (aucun bouton)' : 'rien à montrer'}, comme l’app`, JSON.stringify(r2 && r2.places));
    }
    for (const [status, corps] of [[200, { ok: true, rang: 1, libreLe: 'x' }], [404, { erreur: 'pas-de-place' }], [500, null], [200, { ok: true }], [200, { ok: true, rang: 0 }]]) {
      const a = issueLiberation(status, corps), b = f.ctx.issueLiberationExt(status, corps);
      dit(JSON.stringify(a) === JSON.stringify(b), `P3 issue de « Libérer » (${status} ${JSON.stringify(corps)}) : ${a.issue}, comme l’app`, JSON.stringify({ a, b }));
    }
    let avant = (etat.liberer || []).length;
    let x = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'liberer', compte: '900002' }, ONGLET);
    dit(x && x.ok === false && x.code === 'confirme' && (etat.liberer || []).length === avant, 'P4 sans SA confirmation : rien ne part', JSON.stringify(x));
    x = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'liberer', compte: '../autre', confirme: true }, ONGLET);
    dit(x && x.ok === false && x.code === 'forme' && (etat.liberer || []).length === avant, 'P5 un identifiant mal formé : refusé avant tout appel', JSON.stringify(x));
    const lect0 = etat.lectures;
    x = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'liberer', compte: '900002', confirme: true }, ONGLET);
    const appel = f.j.vrmApi.filter((y) => y.mode === 'liberer-place').pop();
    dit(x && x.ok === true && x.issue === 'ok' && x.libreLe === '2027-01-22T00:00:00.000Z' && appel && appel.methode === 'POST' && appel.corps && appel.corps.compte === '900002' && /^Bearer /.test(String((appel.headers || {}).Authorization || '')),
      'P6 confirmé ⇒ POST mode=liberer-place { compte } au nom de SA session, date de la place libre rendue', JSON.stringify({ x, appel }));
    dit(etat.lectures > lect0, 'P7 après « Libérer », l’offre est RELUE (les places changent à l’écran)', `${lect0} → ${etat.lectures}`);
    etat.reponse = { status: 502, body: { ok: true } };
    avant = etat.lectures;
    x = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'liberer', compte: '900002', confirme: true }, ONGLET);
    dit(x && x.ok === false && x.issue === 'ko' && etat.lectures === avant, 'P8 une réponse illisible : « ko », jamais « fait », rien relu', JSON.stringify(x));
    const f0 = faireFond({ src, connecte: '900001', comptes: COMPTES, store: { __sansSession: true }, vrm: fauxVrm({ cv: CV_LU }) });
    x = await f0.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'liberer', compte: '900002', confirme: true }, ONGLET);
    dit(x && x.ok === false && !f0.j.vrmApi.some((y) => y.mode === 'liberer-place'), 'P9 pas connecté à VRM : rien ne part', JSON.stringify(x));
  }
  // ── Le panneau ────────────────────────────────────────────────────────────────────
  const B = lire('vrm-badge.js').replace(/\/\*[\s\S]*?\*\//g, '');
  const sansCom = B.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  dit(/placesHtml8\(o\)/.test(sansCom) && /data-place-liberer/.test(sansCom) && /data-place-oui/.test(sansCom), 'P10 la feuille des offres montre les places, « Libérer » demande SA confirmation');
  dit(/envoiOffres8\(\{ quoi: 'liberer', compte, confirme: true \}/.test(sansCom), 'P11 le « oui » de la confirmation envoie `confirme: true` (sinon le fond refuse)');
  dit(!/FIXER_MINI_URL/.test(sansCom) && /fixerMini\(n\)/.test(sansCom) && /data-fav-fixer/.test(sansCom), 'M1 « Fixer » (favoris sans prix mini) : un bouton du panneau, plus aucun lien vers l’app');
  dit(/k: 'mini'/.test(sansCom) && /geste6\.k === 'mini'/.test(sansCom) && /data-mini-poser/.test(sansCom), 'M2 « Fixer » ouvre la feuille « Prix mini » du panneau (Articles)');
  dit(/data-mini-poser[\s\S]{0,1500}envoyer6\(\{ action: 'prixMiniCarte', quoi: 'poser', articles: rep, confirme: true \}/.test(sansCom), 'M3 l’enregistrement passe par `prixMiniCarte` « poser », confirmé');
  // ── T. Les textes, 5 langues ──────────────────────────────────────────────────────────
  const U = lire('vrm-ui.js');
  const cles = ['pl_groupe', 'pl_liberer', 'pl_liberer_court', 'pl_compte', 'pl_gelee', 'pl_gelee_le', 'pl_passu', 'pl_regle', 'pl_conf_titre', 'pl_conf_desc', 'pl_conf_non', 'pl_conf_ok', 'pl_ok', 'pl_ko', 'pl_aucune',
    'mi_rien', 'mi_sans_num_1', 'mi_sans_num', 'mi_enregistrer', 'mi_rien_change', 'mi_ok'];
  const manque = cles.filter((k) => { const m = new RegExp('\\n\\s+' + k + ': \\{([^\\n]*)\\},?\\n').exec(U); return !m || !['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp('\\b' + l + ': "[^"]+"').test(m[1])); });
  dit(!manque.length, `T1 les ${cles.length} textes ajoutés existent en fr, en, es, it, de`, manque.join(', '));
  const nonUtilises = cles.filter((k) => !new RegExp(`'${k}'`).test(sansCom));
  dit(!nonUtilises.length, `T2 le panneau les emploie (${cles.length - nonUtilises.length}/${cles.length})`, nonUtilises.join(', '));

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc en erreur : ' + (e && e.stack || e)); process.exit(1); });
