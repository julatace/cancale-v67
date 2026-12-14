#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE LIEN EXTENSION → VRM, FAMILLE PAR FAMILLE (10 déc., ext. 5.594, lot « Extension magnifique ») — EXÉCUTÉ
//      node scripts/audit-lien-parfait.cjs [--src background.js] [--prouve]
//
//  Julien : « Ça doit bien envoyer toutes les données à VRM […] Une connexion entre les deux parfaite. » Le VRAI background.js
//  dans un vm (scripts/_fond-vm.cjs), base inventée qui sait REFUSER une écriture (503) puis la reprendre :
//   L1  chaque famille captée (dressing, ventes, achats, boîte, conversation, notifications, litige, envoi, porte-monnaie,
//       transaction, bordereau, Vestiaire, Leboncoin) : une écriture refusée (base muette) est GARDÉE dans
//       `chrome.storage.local` (`vrmFileCaptures`), au nom du compte VRM — jamais perdue en silence ;
//   L2  la base revient : le rejeu l'écrit, la file se vide ;
//   L3  la base a déjà plus frais : le rejeu n'écrase rien ;
//   L4  la lecture de contrôle ratée : RIEN n'est écrit (§5 « lecture KO, écriture OK » est le cas qui détruit) ;
//   L5  `accueilEtat` dit la file : « N lectures gardées ici », le dernier envoi accepté, le refus plus récent.
//  Rouge sur le code d'avant (5.592 : conversations, notifications, litiges, envois jamais rejoués ; pas d'`accueilEtat`).
//  `--prouve` : la famille des conversations retirée de la règle ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const SRC = arg('src') || path.join(RACINE, 'vinted-sync-extension', 'background.js');

if (process.argv.includes('--prouve')) {
  const s = fs.readFileSync(SRC, 'utf8');
  const MUT = [['|conv_\\d+|', '|', 'les conversations hors de la file']];
  let r = 0;
  for (const [a, b, nom] of MUT) {
    if (!s.includes(a)) { console.log(`  ❌ mutation introuvable : ${nom}`); continue; }
    const p = path.join(os.tmpdir(), 'lien-mut-' + process.pid + '.js'); fs.writeFileSync(p, s.replace(a, b));
    const x = spawnSync(process.execPath, [__filename, '--src', p], { encoding: 'utf8' });
    console.log(`  ${x.status !== 0 ? '✅' : '❌'} mutation « ${nom} » ⇒ ${x.status !== 0 ? 'rouge' : 'VERT'}`); if (x.status !== 0) r++;
    fs.rmSync(p, { force: true });
  }
  console.log(`\n${r === MUT.length ? '✅' : '❌'} --prouve : ${r}/${MUT.length}`); process.exit(r === MUT.length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log(`  ✅ ${q}`); } else { ko++; console.log(`  ❌ ${q}${d ? ' — ' + String(d).slice(0, 300) : ''}`); } };
const FAMILLES = ['harvest_111_listings', 'harvest_111_orders_sold', 'harvest_111_orders_purchased', 'harvest_111_inbox', 'harvest_111_conv_5001', 'harvest_111_notifications',
  'harvest_111_litige_77', 'harvest_111_ship_88', 'harvest_111_billing', 'harvest_111_txn_4242', 'harvest_111_label_4242', 'vc_ventes', 'lbc_listings'];

(async () => {
  let muette = true, lectureMuette = false;
  const f = faireFond({ src: SRC, ecritureKO: () => muette, lectureKO: (u) => lectureMuette && /id=in\.\(/.test(u) });
  const C = f.ctx;
  if (typeof C.supabaseUpsert !== 'function' || typeof C.viderFileCaptures !== 'function') { dit(false, 'les fonctions d’envoi existent'); process.exit(1); }
  const T = Date.now();
  // L1 : chaque famille, base muette ⇒ gardée.
  for (const id of FAMILLES) {
    const r = await C.supabaseUpsert('app_data', [{ id, data: { capturedAt: new Date(T - 60000).toISOString(), payload: { banc: id } } }], 'id');
    await new Promise((x) => setTimeout(x, 30));
    const l = (await C.chrome.storage.local.get('vrmFileCaptures')).vrmFileCaptures || [];
    const garde = l.some((e) => e.owner === 'owner-banc' && e.rows.some((x) => x.id === id));
    dit(r !== true && garde, `L1 ${id} : base muette ⇒ gardée ici, au nom du compte VRM`, JSON.stringify({ r, n: l.length }));
  }
  // L5 : l'Accueil le dit.
  if (typeof C.accueilEtat === 'function') {
    const a = await C.accueilEtat();
    dit(a && a.lien && a.lien.attente && a.lien.attente.captures === FAMILLES.length, `L5 l’Accueil dit « ${FAMILLES.length} lectures gardées ici »`, JSON.stringify(a && a.lien));
  } else dit(false, 'L5 `accueilEtat` existe');
  // L4 : lecture de contrôle ratée ⇒ rien écrit.
  muette = false; lectureMuette = true;
  const avant = Object.keys(f.lignes).filter((k) => FAMILLES.includes(k)).length;
  await C.viderFileCaptures();
  const apres4 = Object.keys(f.lignes).filter((k) => FAMILLES.includes(k)).length;
  dit(avant === 0 && apres4 === 0, 'L4 la lecture de contrôle ratée : rien n’est écrit', `${avant} → ${apres4}`);
  // L3 : la base a plus frais pour une ligne ⇒ celle-là n'est pas écrasée.
  lectureMuette = false;
  f.lignes['harvest_111_inbox'] = { capturedAt: new Date(T).toISOString(), payload: { plusFrais: true } };
  await C.viderFileCaptures();
  dit(f.lignes['harvest_111_inbox'] && f.lignes['harvest_111_inbox'].payload && f.lignes['harvest_111_inbox'].payload.plusFrais === true, 'L3 la base a plus frais : rien d’écrasé');
  // L2 : le reste est écrit, la file se vide.
  const ecrites = FAMILLES.filter((id) => id !== 'harvest_111_inbox' && f.lignes[id] && f.lignes[id].payload && f.lignes[id].payload.banc === id);
  const reste = ((await C.chrome.storage.local.get('vrmFileCaptures')).vrmFileCaptures || []).length;
  dit(ecrites.length === FAMILLES.length - 1 && reste === 0, `L2 la base revient : ${ecrites.length}/${FAMILLES.length - 1} écrites, la file vide`, FAMILLES.filter((id) => !ecrites.includes(id)).join(' '));
  if (typeof C.accueilEtat === 'function') {
    const a = await C.accueilEtat();
    dit(a && a.lien && a.lien.attente && a.lien.attente.captures === 0, 'L5 l’Accueil ne dit plus rien d’en attente', JSON.stringify(a && a.lien && a.lien.attente));
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-lien-parfait : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
