#!/usr/bin/env node
// audit-favoris-suivi (1er janv. 2027) — LE SUIVI DES MESSAGES AUX FAVORIS (src/favorisPilote/suivi.js) et LE COMPTE D'UN FIL SOUS UN SITE
// (src/filUnique.js `compteDuFil`). On EXÉCUTE les deux règles sur des données inventées.
//  S1 pas lu ⇒ « pas su » (null) partout, jamais 0 ; S2 envoyés du jour : file et journal réunis, une personne une fois, le bilan du serveur
//  gagne s'il en sait plus, hier jamais compté ; S3 en attente : SES envois + ceux à examiner ; éteint ⇒ les siens seuls ; compte inconnu ⇒ null ;
//  S4 réponses : aucune ligne de l'extension ⇒ null ; S5 échecs avec leur raison ; S6 l'interrupteur : trois états ;
//  F1 sous Vinted, un fil à deux sites prend le compte VINTED, même si le dernier message vient d'eBay ; hors d'un site, le dernier.
// --mutation : chaque règle affaiblie fait rougir SON contrôle.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
process.env.TZ = 'Europe/Paris';
const MUT = { S1: ["if (!sansListe)", "if (true)"], S2: ["&& !m.has(String(x.notificationId))", "&& (m.set('d' + x.at, {}), true)"], S3: [": null) : 0;", ": 0) : 0;"], S4: ["Array.isArray(reponses) && reponses.length ?", "true ?"], S5: ["|| x.etat === 'verifier');", ");"], S6: ["vue === undefined || vue === null ? null :", "!vue ? false :"], F1: ["if (ici && ici.length)", "if (false)"] };
async function juger(mut) {
  const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'suivi-')), rouges = []; let n = 0;
  const copie = (src, nom) => { let s = fs.readFileSync(path.join(R, src), 'utf8'); if (mut && s.includes(MUT[mut][0])) s = s.replace(MUT[mut][0], MUT[mut][1]); s = s.replace(/from '(\.[^']+)'/g, (_, p) => `from '${pathToFileURL(path.resolve(path.dirname(path.join(R, src)), p)).href}'`); const f = path.join(dos, nom); fs.writeFileSync(f, s); return import(pathToFileURL(f).href); };
  const { suiviFavoris, autoAllume } = await copie('src/favorisPilote/suivi.js', 's.mjs'), { compteDuFil } = await copie('src/filUnique.js', 'f.mjs');
  const dit = (c, k, q, d) => { n++; if (!c) rouges.push(k); if (!mut) console.log(`  ${c ? '✅' : '❌'} ${k} ${q}${c ? '' : ' — ' + JSON.stringify(d)}`); };
  const T = Date.parse('2027-01-01T15:00:00+01:00'), H = 3600e3;
  const P = [{ id: 'a', cle: 'a', pseudo: 'p_a', etat: 'envoye' }, { id: 'b', cle: 'b', pseudo: 'p_b', etat: 'pas', raison: 'reservee', heure: T - H }, { id: 'c', cle: 'c', pseudo: 'p_c', etat: 'verifier', heure: T }, { id: 'd', cle: 'd', pseudo: 'p_d', etat: 'envoye', resultat: 'reponse' }];
  const vue = { active: true, prochain: T + 60000, jobs: [{ notificationId: 'a', etat: 'envoye', envoyeLe: T - H }, { notificationId: 'h', etat: 'envoye', envoyeLe: T - 20 * H }, { notificationId: 'x', etat: 'reserve' }, { notificationId: 'y', etat: 'attente' }, { notificationId: 'z', etat: 'attente', auto: true }],
    auto: { reglages: { actif: true }, aVenir: 7, jour: { j: '2027-01-01', envoyes: 2 }, journal: [{ etat: 'envoye', at: T - H, notificationId: 'a' }, { etat: 'envoye', at: T - 2 * H, notificationId: 'd' }] } };
  const f = (o) => suiviFavoris({ vue, personnes: P, reponses: [{}], maintenant: T, ...o });
  const rien = f({ vue: undefined, personnes: [], lecture: true, reponses: [{}] });
  dit(['cours', 'attente', 'jour', 'repondu', 'echec'].every((k) => rien[k].n === null), 'S1', 'pas lu : « pas su » partout, jamais 0', rien);
  const s = f({}); dit(s.jour.n === 2 && s.jour.l.map((x) => x.pseudo).join() === 'p_a,p_d', 'S2', 'envoyés du jour : une personne une fois, hier pas compté', s.jour);
  dit(f({ vue: { ...vue, auto: { ...vue.auto, jour: { j: '2027-01-01', envoyes: 9 } } } }).jour.n === 9 && f({ vue: { ...vue, auto: { ...vue.auto, jour: { j: '2026-12-31', envoyes: 9 } } } }).jour.n === 2, 'S2', 'le bilan du serveur, seulement s\'il est d\'aujourd\'hui', '');
  const sansN = { ...vue.auto }; delete sansN.aVenir;
  dit(s.cours.n === 1 && s.attente.n === 8 && f({ vue: { ...vue, auto: { ...vue.auto, reglages: { actif: false } } } }).attente.n === 1 && f({ vue: { ...vue, auto: sansN } }).attente.n === null, 'S3', 'en attente : les siens + à examiner ; éteint : les siens ; pas su : null', s.attente);
  dit(s.repondu.n === 1 && f({ reponses: null }).repondu.n === null && f({ reponses: [] }).repondu.n === null, 'S4', 'réponses : rien de lu ⇒ pas su', s.repondu);
  dit(s.echec.n === 2 && s.echec.l[0].verifier && s.echec.l[1].raison === 'reservee', 'S5', 'échecs : pas partis et à vérifier, avec la raison', s.echec);
  dit(autoAllume(undefined) === null && autoAllume(null) === null && autoAllume({}) === false && autoAllume(vue) === true, 'S6', 'l\'interrupteur : pas su, éteint, allumé', '');
  const V = { plateforme: 'vinted', uid: '1', at: 1 }, E = { plateforme: 'ebay', uid: 'e', at: 2 }, fil = { convs: [V, E], dernier: E };
  dit(compteDuFil(fil, 'vinted') === V && compteDuFil(fil, 'ebay') === E && compteDuFil(fil) === E, 'F1', 'sous un site, le compte de CE site', '');
  fs.rmSync(dos, { recursive: true, force: true }); return { n, rouges };
}
(async () => {
  const r = await juger(''); let faux = 0;
  if (process.argv.includes('--mutation')) for (const m of Object.keys(MUT)) { const x = await juger(m), pris = x.rouges.includes(m); if (!pris) faux++; console.log(`  ${pris ? '✅' : '❌'} mutation ${m} ${pris ? 'attrapée' : 'PASSE INAPERÇUE'}`); }
  console.log(`\naudit-favoris-suivi : ${r.n - r.rouges.length} verts, ${r.rouges.length + faux} rouge(s)`); process.exit(r.rouges.length || faux ? 1 : 0);
})().catch((e) => { console.error('❌ ' + (e && e.stack || e)); process.exit(1); });
