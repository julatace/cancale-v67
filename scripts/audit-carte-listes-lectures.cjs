#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE PANNEAU NE RELIT PAS LE RÉGLAGE « NOTE DES ACHETEURS » POUR CHAQUE LIGNE (4 déc., R8 erreurs de la prod)
//
//  Mesuré sur les journaux de la base (edge_logs, 3 déc.) : jusqu'à 16 000 lectures par heure de
//  `vrm_reglages_auto?select=cles` et 13 800 de `main?select=vinted_bleam`, venues de l'extension — plus de la moitié de
//  tout le trafic. La cause : `carteListes` (le panneau) appelait `noteEtiquetteSue` pour CHAQUE conversation (40) et
//  CHAQUE offre (40), et chaque appel relisait le réglage (`noteReglageCompte` → `bleamCompte` → `lireMain`, 2 requêtes) :
//  ~160 lectures à chaque rafraîchissement du panneau.
//
//  Cet audit EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) : 40 conversations rangées, chacune avec son acheteur,
//  et compte les lectures du réglage pendant UN `carteListes`. Il juge :
//   A. le nombre de lectures des réglages NE DÉPEND PAS du nombre de lignes (4 ou 40 conversations : le même), et
//      `main → vinted_bleam` est lu au plus 2 fois (le bloc Automatisations et les notes), jamais une fois par ligne ;
//   B. chaque conversation porte toujours SON étiquette de note (la même règle, le même seuil qu'avant) ;
//   C. réglage illisible ⇒ l'étiquette retombe sur le réglage par défaut (comme avant), rien ne casse.
//  `--prouve` : rouge sur origin/main, puis chaque mutation rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const RACINE = process.env.LECT_RACINE || path.join(__dirname, '..');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const SRC = path.join(RACINE, 'vinted-sync-extension', 'background.js');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 300) : '')); } };
const T0 = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
const N = 40;

function monde({ reglageKO = false, n = N } = {}) {
  const convs = Array.from({ length: n }, (_, i) => ({ id: 70000 + i, description: 'Bonjour', updated_at: iso(T0 - i * 60000), opposite_user: { id: 9000 + i, login: 'acheteur_' + i }, item_photos: [] }));
  const lignes = {
    main: { vinted_bleam: { v: 1, comptes: { 111: { noteAcheteurs: { seuil: 4.5 } } } }, vinted_annonce_numeros: {} },
    vrm_reglages_auto: { v: 1, rev: 1, cles: {} },
    harvest_111_inbox: { type: 'inbox', capturedAt: iso(T0 - 60000), payload: { conversations: convs } },
  };
  // Une conversation sur deux est RANGÉE avec la note de l'acheteur (le reste : « pas su »).
  // … et chacune porte une OFFRE en attente de son acheteur (la forme captée : `offer_request_message`, statut 10).
  for (let i = 0; i < n; i += 2) lignes[`harvest_111_conv_${70000 + i}`] = { capturedAt: iso(T0 - 60000), payload: { conversation: { id: 70000 + i, description: 'Paire ' + i, updated_at: iso(T0 - 60000),
    opposite_user: { id: 9000 + i, login: 'acheteur_' + i, feedback_reputation: i % 4 === 0 ? 0.6 : 0.98, review_count: 30 }, transaction: { item_id: 5000000 + i, item_title: 'Paire ' + i },
    messages: [{ entity_type: 'offer_request_message', created_at_ts: Math.floor((T0 - 120000) / 1000), entity: { user_id: 9000 + i, status: 10, current: true, price: { amount: '40.0' }, transaction_id: 800000 + i, offer_request_id: 600000 + i } }] } } };
  const f = faireFond({ src: SRC, connecte: '111', lignes, comptes: [{ vinted_user_id: '111', login: 'shop_sophie', domain: 'www.vinted.fr' }] });
  f.ctx.compteConnecte = async () => '111';
  f.ctx.retourSurVinted = async () => ({ ok: true });
  f.ctx.relireDepuisPanneau = async () => true;   // (2 janv. 2027) la relecture passe par là : hors de ce compteur, comme avant
  // Le compteur : chaque lecture du réglage (les deux lignes que `lireMain([vinted_bleam])` lit).
  f.lectReglage = [];
  const fetch0 = f.ctx.fetch;
  f.ctx.fetch = async (url, opts) => {
    const u = decodeURIComponent(String(url));
    const m = String((opts && opts.method) || 'GET').toUpperCase();
    if (m === 'GET' && /\/rest\/v1\/app_data\?/.test(u) && (/id=eq\.vrm_reglages_auto&select=cles:data->cles/.test(u) || /id=eq\.main&select=vinted_bleam:data->vinted_bleam(&|$)/.test(u))) {
      f.lectReglage.push(u.replace(/^.*\/rest\/v1\//, ''));
      if (reglageKO) return new Response('{"message":"panne"}', { status: 503 });
    }
    return fetch0(url, opts);
  };
  return f;
}

(async () => {
  console.log('A–B. Un rafraîchissement du panneau, 40 conversations');
  try {
    const f = monde();
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    const l = (r && r.messages && r.messages.liste) || [];
    dit(l.length === N, `les ${N} conversations rendues`, JSON.stringify({ n: l.length, ok: r && r.ok }));
    const bleam = f.lectReglage.filter((x) => /select=vinted_bleam/.test(x)).length;
    dit(bleam > 0 && bleam <= 2, `A. \`main → vinted_bleam\` lu au plus 2 fois pour ${N} lignes — vu ${bleam}`);
    const f4 = monde({ n: 4 });
    await f4.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    dit(f.lectReglage.length === f4.lectReglage.length, `A. autant de lectures des réglages pour ${N} lignes que pour 4 (${f.lectReglage.length} / ${f4.lectReglage.length})`, f.lectReglage.slice(0, 6).join(' | '));
    const notes = l.map((x) => x.note);
    dit(notes.every((x) => x && typeof x === 'object'), 'B. chaque conversation porte son étiquette de note', JSON.stringify(notes.slice(0, 3)));
    const offres = (r && Array.isArray(r.offres)) ? r.offres : [];
    dit(offres.length === N / 2 && offres.every((x) => x.note && typeof x.note === 'object'), `B. les ${N / 2} offres en attente rendues, chacune avec son étiquette`, JSON.stringify({ n: offres.length, o0: offres[0] }));
    const basse = l.find((x) => x.conv === '70000'), haute = l.find((x) => x.conv === '70002'), inconnue = l.find((x) => x.conv === '70001');
    dit(basse && basse.note && basse.note.ambre === true && haute && haute.note && haute.note.ambre === false, 'B. SON seuil (4,5 ★) appliqué : ★ 3 signalée, ★ 4,9 non', JSON.stringify({ b: basse && basse.note, h: haute && haute.note }));
    dit(inconnue && inconnue.note && inconnue.note.k != null, 'B. une note pas rangée reste « pas su » (étiquette sans étoiles inventées)', JSON.stringify(inconnue && inconnue.note));
  } catch (e) { dit(false, 'A–B — a levé', e && (e.stack || e.message)); }

  console.log('C. Réglage illisible');
  try {
    const f = monde({ reglageKO: true });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    const l = (r && r.messages && r.messages.liste) || [];
    dit(r && r.ok && l.length === N && l.every((x) => x.note && typeof x === 'object'), 'C. réglage illisible ⇒ le panneau s’affiche, étiquettes au réglage par défaut', JSON.stringify({ ok: r && r.ok, n: l.length, n0: l[0] && l[0].note }));
    const f4 = monde({ reglageKO: true, n: 4 });
    await f4.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    dit(f.lectReglage.length === f4.lectReglage.length, `C. et une panne ne fait pas relire le réglage ligne par ligne (${f.lectReglage.length} / ${f4.lectReglage.length})`);
  } catch (e) { dit(false, 'C — a levé', e && (e.stack || e.message)); }

  console.log(`\n${ok} ✅  ${ko} ❌`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko ? 1 : 0);
})();

async function prouver() {
  const iA = process.argv.indexOf('--avant'); const ref = iA > 0 ? process.argv[iA + 1] : 'origin/main';
  const lancer = (racine) => { try { cp.execFileSync(process.execPath, [path.join(racine, 'scripts', 'audit-carte-listes-lectures.cjs')], { env: Object.assign({}, process.env, { LECT_RACINE: racine }), stdio: 'pipe' }); return 0; } catch (e) { return e.status || 1; } };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lect-'));
  cp.execSync(`git -C "${RACINE}" archive ${ref} | tar -x -C "${tmp}"`);
  fs.copyFileSync(__filename, path.join(tmp, 'scripts', 'audit-carte-listes-lectures.cjs'));
  const avant = lancer(tmp);
  console.log(avant ? `🔴 sur ${ref} : rouge (attendu)` : `⚠️ sur ${ref} : VERT — l’audit ne prouve rien`);
  let rate = avant ? 0 : 1;
  const MUT = [
    ['réglage relu par conversation', "x.note = await noteEtiquetteSue(u, o, brutes[x.conv] || null, await rnote())", "x.note = await noteEtiquetteSue(u, o, brutes[x.conv] || null)"],
    ['réglage relu à chaque appel (pas de mémoire)', "rnoteP = rnoteP || noteReglageCompte(u)", "rnoteP = noteReglageCompte(u)"],
    ['réglage relu par offre', "note: await noteEtiquetteSue(u, x.acheteur, x.noteBrute, await rnote())", "note: await noteEtiquetteSue(u, x.acheteur, x.noteBrute)"],
    ['réglage passé ignoré', "const R = R0 || (await noteReglageCompte(uid)) || naReglage(null);", "const R = (await noteReglageCompte(uid)) || naReglage(null);"],
    ['seuil perdu (réglage par défaut forcé)', "const R = R0 || (await noteReglageCompte(uid)) || naReglage(null);", "const R = naReglage(null);"],
  ];
  for (const [nom, de, vers] of MUT) {
    const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'lect-m-'));
    for (const d of ['scripts', 'vinted-sync-extension', 'api', 'src', 'package.json']) cp.execSync(`cp -r "${path.join(RACINE, d)}" "${t2}/${d}"`);
    const fic = path.join(t2, 'vinted-sync-extension', 'background.js'), s = fs.readFileSync(fic, 'utf8'), s2 = s.split(de).join(vers);
    if (s2 === s) { console.log(`⚠️ mutation « ${nom} » : motif introuvable`); rate++; continue; }
    fs.writeFileSync(fic, s2);
    const r = lancer(t2);
    console.log(r ? `🔴 mutation « ${nom} » : rouge (attendu)` : `⚠️ mutation « ${nom} » : VERTE`);
    if (!r) rate++;
    fs.rmSync(t2, { recursive: true, force: true });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (rate) process.exit(1);
}
