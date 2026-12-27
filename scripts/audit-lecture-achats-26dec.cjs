#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT (26 déc. 2026, extension 5.806) — L'ESSENTIEL LU D'ABORD, LA CARTE DE VINTED, LE BON IDENTIFIANT, L'OFFRE AU-DESSUS.
//  Julien : « mes potes testent, ça ne marchait pas de leur côté, c'est la lecture » · « appuie-toi sur la carte de l'application Vinted,
//  avec tous les points relais » · « quand la personne atteint la limite, ça propose le forfait supérieur ».
//   E  20 lectures de détail déjà faites : l'essentiel (classe 'essentiel') se lit quand même, 40 au plus ; pause et autre compte ⇒ rien ;
//   P  la carte de Vinted : chaque point GARDÉ (code chez Vinted), adresse et position, 150 au plus, lecture ratée ⇒ null ;
//   M  l'auteur d'un message ou d'une offre est l'id du PROFIL, jamais l'id de session ;
//   A  l'app relie un point par nom + code postal à la carte de Vinted (l'adresse n'est plus jetée) ;
//   O  l'IA au bout : 9,99 ⇒ 19,99 ; 19,99 ⇒ 24,99 ; 24,99 et « pas su » ⇒ rien.
//  Exécute les vrais fichiers. Données inventées. `--src` : une autre copie de background.js (celle d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), src = cheminSource();
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 260) : '')); } };
const essaie = async (q, f) => { try { await f(); } catch (e) { ko++; console.log(`  ❌ ${q} a levé : ${e && e.message}`); } };
const UID = '515151', PID = '7000515', acc = { vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr' };
const fond = (o = {}) => faireFond({ src, lignes: {}, connecte: UID, store: {}, comptes: [acc], ...o });
(async () => {
  await essaie('E', async () => {
    const t = Date.now(), plein = (n) => Array.from({ length: n }, (_, i) => t - 1000 * (i + 1));
    const f = fond({ store: { vrmLectures: { [UID]: plein(20) } } });
    dit((await f.ctx.gardeLecture(UID, acc, 'photos')) !== null, 'E1 les 20 lectures de détail faites : les photos attendent');
    dit((await f.ctx.gardeLecture(UID, acc, 'essentiel')) === null, 'E2 l’essentiel (ventes, achats, annonces) se lit quand même');
    let n = 1; while (n < 60 && (await f.ctx.gardeLecture(UID, acc, 'essentiel')) === null) n++;
    dit(n === 40, 'E3 40 lectures essentielles par heure au plus', n);
    dit(((f.store.vrmLectures || {})[UID] || []).length === 20, 'E4 rien pris au compte des détails');
    const g = fond({ connecte: '999' });
    dit((await g.ctx.gardeLecture(UID, acc, 'essentiel') || {}).code === 'autre-compte', 'E5 un autre compte dans l’onglet : rien');
    const p = fond({ store: { vrmPauseVinted: { jusqua: t + 600000, status: 403, at: t } } });
    dit((await p.ctx.gardeLecture(UID, acc, 'essentiel') || {}).code === 'vinted-pause', 'E6 pause posée par un 403 : rien');
  });
  const pt = (code, x = {}) => ({ point: { code, name: 'Tabac Banc ' + code, address_line1: '12 Rue du Banc', postal_code: '35000', city: 'Rennes', latitude: 48.1, longitude: -1.6, carrier_code: 'relais-banc', ...x } });
  await essaie('P', async () => {
    const id = `harvest_${UID}_pickup_points`;
    const f = fond({ lignes: { [id]: { type: 'pickup_points', vus: [{ code: 'A', name: 'Ancien nom', address: 'x', latitude: 1, longitude: 1, carrier_code: 'relais-banc' }, { code: 'Z', name: 'Garde Z', address: '1 rue Z, 35000 Rennes', latitude: 2, longitude: 2, carrier_code: 'relais-banc' }] } } });
    const m = await f.ctx.memoirePointsRelais(id, { shipping_points: [pt('A'), pt('B', { latitude: null }), pt('C', { address_line1: '' })] });
    dit(m.length === 2 && m[0].name === 'Tabac Banc A' && m[1].code === 'Z', 'P1 un point revu est mis à jour, un ancien reste, sans position ou sans adresse ⇒ pas gardé', m);
    const d = f.ctx.pointsRelaisDe({ nearby_drop_off_points: { carrier: { name: 'Relais Banc' }, drop_off_points: [{ code: 'D', name: 'Dépôt', drop_off_point_address: '3 Rue D, 35000 Rennes', latitude: '48.2', longitude: '-1.7' }] } });
    dit(d.length === 1 && d[0].address === '3 Rue D, 35000 Rennes' && d[0].latitude === 48.2, 'P2 la forme des points de dépôt aussi', d);
    const gros = await f.ctx.memoirePointsRelais(id, { shipping_points: Array.from({ length: 300 }, (_, i) => pt('N' + i)) });
    dit(gros.length === 150, 'P3 150 points par compte au plus', gros.length);
    const k = fond({ lectureKO: (u) => /pickup_points/.test(u) });
    dit((await k.ctx.memoirePointsRelais(id, { shipping_points: [pt('A')] })) === null, 'P4 lecture ratée ⇒ null (rien ne sera écrit)');
  });
  await essaie('M', async () => {
    const f = fond({ lignes: { [`harvest_${UID}_profile`]: { payload: { user: { id: Number(PID) } } } } });
    dit((await f.ctx.moiVinted(UID)) === PID, 'M1 l’id du membre vient de SON profil');
    dit((await fond().ctx.moiVinted(UID)) === UID, 'M2 profil pas lu : l’id de session, comme avant');
    const fil = { messages: [{ id: 5, entity_type: 'message', entity: { user_id: Number(PID), body: 'Bonjour, toujours disponible' } }] };
    dit(f.ctx.monMessageFavori(fil.messages, await f.ctx.moiVinted(UID)) === true && f.ctx.monMessageFavori(fil.messages, UID) === false, 'M3 SON message est reconnu par l’id du profil (jamais par l’id de session)');
    const bg = fs.readFileSync(src, 'utf8').replace(/\/\/.*$/gm, '').replace(/function (issueRelectureFavori|messagePhotoDans)\([^)]*\)[^\n]*(\n  if[^\n]*){0,2}/g, '');   // les deux règles elles-mêmes reçoivent déjà l’id du membre
    dit(!/(messageFavoriDans|messagePhotoDans|monMessageFavori|messagesEcritsMessagerie|personnesConvFavori)\((?:cv?2?|cv\.\w+|msgsBruts|bruts|r\.json|rq\.json|msgs|cv\.opposite_users), ?(?:uid|e\.uid|st\.uid)\b/.test(bg), 'M4 plus aucun appel ne compare un auteur à l’id de session');
  });
  await essaie('A', async () => {
    const t = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');
    const i = t.indexOf('const extractPickupPoints = (payload) => {'), j = t.indexOf('\n};', i) + 3;
    const extraire = vm.runInNewContext('const cleTransporteur = (x) => x;' + t.slice(i, j) + ';extractPickupPoints', {});
    const pts = extraire([{ shipping_points: [pt('A')] }, [{ code: 'V', name: 'Tabac de la Vue', address: '4 Place du Banc, 35000 Rennes', latitude: 48.3, longitude: -1.65, carrier_code: 'relais-banc' }]]);
    dit(pts.length === 2 && pts[0].adresse === '12 Rue du Banc, 35000 Rennes' && pts[1].adresse === '4 Place du Banc, 35000 Rennes', 'A1 l’adresse de chaque point est gardée', pts);
    const { repereDepuisPointsVinted } = await import('file://' + path.join(R, 'src/relaisColis.js'));
    const r = repereDepuisPointsVinted({ nom: 'Tabac de la Vue', cp: '35000' }, pts);
    dit(!!r && r.source === 'vinted' && r.lat === 48.3, 'A2 le point de l’e-mail est placé par la carte de Vinted (nom + code postal)', r);
    dit(repereDepuisPointsVinted({ nom: 'Tabac de la Vue', cp: '29200' }, pts) === null, 'A3 même nom, autre ville ⇒ jamais relié');
  });
  await essaie('O', async () => {
    const t = fs.readFileSync(path.join(R, 'src/abonnement/IaHorsOffre.jsx'), 'utf8');
    const i = t.indexOf('export function offreAuDessusIa'), j = t.indexOf('// La carte de l', i);
    const f = vm.runInNewContext('const offreIa = () => "pro"; const illimiteOuvertAuxClients = () => ouvert;' + t.slice(i, j).replace(/export /g, '') + ';({ offreAuDessusIa, iaAuBout })', { ouvert: true });
    dit(f.offreAuDessusIa('extension') === 'pro' && f.offreAuDessusIa('pro') === 'illimite' && f.offreAuDessusIa('illimite') === null && f.offreAuDessusIa(null) === null, 'O1 9,99 ⇒ 19,99 · 19,99 ⇒ 24,99 · au-dessus, ou pas su ⇒ rien');
    const e = (a, b, x = {}) => ({ ok: true, actif: true, annonces: { utilise: a, total: 20 }, reponses: { utilise: b, total: 0 }, ...x });
    dit(f.iaAuBout(e(20, 0)) === 'annonces' && f.iaAuBout(e(19, 0)) === null && f.iaAuBout(null) === null && f.iaAuBout(e(20, 0, { ok: false })) === null, 'O2 au bout = tout utilisé, LU au serveur (0 réponse comprise dans l’offre n’est pas une limite)');
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-lecture-achats-26dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
