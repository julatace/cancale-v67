#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-lbc-ventes-fausses (20 déc.) — Julien, le soir où il relie Leboncoin (ext. 5.720) :
//  « des ventes bizarres : une veste Nike à 2 500 €, une bague à 1 500 €… ce ne sont pas mes ventes ; j'en ai 6 en
//  ligne et ça m'en met 19 ; mes messages ne sont pas lus ».
//
//  Mesuré (lecture seule, sa base) — les causes, rejouées ici sur des formes IDENTIQUES (valeurs inventées) :
//   P · le PANNEAU Leboncoin de l'extension (`carteListesSite`) montrait toutes les transactions de `lbc_ventes` —
//       ses ACHATS (`isSeller: false`) et les rôles pas sus (`isSeller` absent, liste v3), annulées comprises — et le
//       prix Leboncoin en CENTIMES comme des euros ; ses annonces au statut brut `active`, même sorties de sa liste
//       complète (`plusVueAt`) depuis des semaines ⇒ 8 + 11 = 19 « en vente ».
//   B · la BOÎTE : aucune ligne `lbc_boite` — la liste de ses conversations n'était lue que si SA page ouvrait
//       « Messages » ou par la veille du mode ordinateur allumé (éteinte par défaut).
//   R · le ROBOT et les notifications disaient « vente » pour toute la liste (achats compris).
//  Chaque partie EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs). 50 sosies : achats, rôles pas sus, annulées,
//  annonces d'autres vendeurs (résultats de recherche), en pause, supprimées, désactivées, sorties de sa liste —
//  aucun ne devient une vente ni une annonce en ligne. `--src chemin` : la preuve sur le code d'AVANT.
//  `--prouve` : chaque mutation réaffaiblit un correctif dans une copie du fond ⇒ rouge.
//  Aucune donnée réelle (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const BG = cheminSource();

if (process.argv.includes('--prouve')) {
  const s0 = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
  const MUT = [
    ['panneau : les achats redeviennent des ventes', ".filter((x) => x && x.isSeller === true && cleCompteCapte(x.account || '') === moi);", ".filter((x) => x && cleCompteCapte(x.account || '') === moi);"],
    ['panneau : le prix en centimes lu comme des euros', 'prix: prixVenteLbcEuros(x.price),', 'prix: euro(x.price),'],
    ['panneau : « plus vue » reste en vente', "  if (sortie === 'plusvue') return 'ferme';\n", ''],
    ['panneau : la pause reste en vente', "  if (sortie === 'pause') return 'masque';\n", ''],
    ['panneau : la vente prouvée reste en vente', "  if (x && x.id != null && vendues && vendues.has(String(x.id))) return 'vendu';\n", ''],
    ['boîte : plus relue seule', " lance('boitelbc', () => boiteLbcTick('alarme'));", ''],
    ['boîte : forme inconnue rangée quand même', "    return { lu: false, code: (r && r.code) || 'muet' };\n  }\n  const convs", "  }\n  const convs"],
    ['boîte : le robot redit la même boîte', 'if (w && w.ok && w.n > 0) {', 'if (w && w.ok) {'],
    ['robot : toute la liste dite « ventes »', "  if (sorte === 'ventes') return fus.filter((v) => v.isSeller === true && !annulee(v));", "  if (sorte === 'ventes') return fus;"],
  ];
  let ratees = 0;
  for (const [nom, avant, apres] of MUT) {
    if (!s0.includes(avant)) { console.log('  ❌ mutation impossible (texte absent) : ' + nom); ratees++; continue; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-vf-'));
    const f = path.join(tmp, 'background.js'); fs.writeFileSync(f, s0.replace(avant, apres));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
    if (!rouge) ratees++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(ratees ? `\n${ratees} mutation(s) non vue(s)` : '\nToutes les mutations rougissent.');
  process.exit(ratees ? 1 : 0);
}

let ko = 0;
const dit = (ok, quoi, detail) => { console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail != null ? ' — ' + String(detail).slice(0, 300) : ''}`); if (!ok) ko++; };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' : exception', e && e.stack || e); } };
const T0 = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString();
const MOI = '00000000-0000-4000-8000-0000000000aa', AUTRE = '00000000-0000-4000-8000-0000000000bb';
const CPT = 'lbc-account:' + MOI;

// ── SES transactions, formes mesurées (valeurs inventées) ──────────────────
const vente = (i, o = {}) => Object.assign({ txId: String(361000000 + i), itemId: String(3271000000 + i), isSeller: true, account: CPT, title: 'Vente ' + i, price: [5800, 7500, 4500][i] || 5000,
  prixListe: [5800, 7500, 4500][i] || 5000, stepStatus: 'validation', dateVente: iso(T0 - (90 - i) * J), label: { voucherUrl: 'https://exemple.invalid/v' + i + '.pdf', reference: 'REF' + i, trackingUrl: 'https://exemple.invalid/t' + i } }, o);
const achat = (i, o = {}) => Object.assign({ txId: String(228000000 + i), itemId: String(2907000000 + i), isSeller: false, account: CPT, title: 'Achat ' + i, price: 1000 + 100 * i, prixListe: 1477 + 100 * i,
  stepStatus: i % 2 ? 'done' : 'validation', dateVente: iso(T0 - (400 + i) * J), label: { reference: 'ACH' + i, trackingUrl: 'https://exemple.invalid/a' + i } }, o);
const inconnue = (i, o = {}) => Object.assign({ txId: String(163000000 + i), account: CPT, title: 'Transaction ' + i, price: 927 + i, prixListe: 927 + i,
  stepStatus: i % 3 === 0 ? 'cancelled' : 'done', dateVente: iso(T0 - (500 + i) * J) }, o);
const ventes = {};
const vraies = [vente(0), vente(1), vente(2)];
const sosiesV = [];
for (let i = 0; i < 20; i++) sosiesV.push(achat(i));
for (let i = 0; i < 20; i++) sosiesV.push(inconnue(i, i % 2 ? { label: { reference: 'I' + i } } : {}));
for (let i = 0; i < 5; i++) sosiesV.push(vente(10 + i, { stepStatus: 'cancelled' }));                 // ses ventes annulées : montrées « annulée », jamais « vendue »
for (let i = 0; i < 5; i++) sosiesV.push(vente(20 + i, { account: 'lbc-account:' + AUTRE }));        // un AUTRE compte
for (const v of [...vraies, ...sosiesV]) ventes[v.txId] = v;

// ── SES annonces + celles d'autrui (résultats de recherche) ────────────────
const ad = (id, o = {}) => Object.assign({ id: String(id), subject: 'Annonce ' + id, price: 48, status: 'active', account: CPT, accountName: 'moi', seenAt: iso(T0 - 60e3), url: 'https://www.leboncoin.fr/ad/chaussures/' + id, images: [] }, o);
const items = {};
const enLigne = []; for (let i = 0; i < 8; i++) enLigne.push(ad(3309900000 + i));
const sosiesA = [];
for (let i = 0; i < 11; i++) sosiesA.push(ad(3270000000 + i, { seenAt: iso(T0 - 40 * J), plusVueAt: iso(T0 - 30 * J) }));     // sorties de sa liste complète
sosiesA.push(ad(3271000000 + 0, { id: vraies[0].itemId }));                                                                  // vendue (prouvée), statut périmé « active »
sosiesA.push(ad(3280000001, { pauseAt: iso(T0 - 10 * 60e3), seenAt: iso(T0 - 20 * 60e3) }));                               // mise en pause depuis VRM
sosiesA.push(ad(3280000002, { status: 'deleted', supprimeeAt: iso(T0 - J) }));
sosiesA.push(ad(3280000003, { status: 'inactive', desactiveeAt: iso(T0 - J) }));
sosiesA.push(ad(3280000004, { status: 'paused' }));
sosiesA.push(ad(3280000005, { status: 'expired' }));
for (let i = 0; i < 25; i++) sosiesA.push(ad(3290000000 + i, { account: i % 2 ? AUTRE : 'lbc-account:' + AUTRE, accountName: 'autrui' }));   // autres vendeurs
for (let i = 0; i < 5; i++) { const a = ad(3295000000 + i); delete a.account; delete a.accountName; sosiesA.push(a); }                    // sans compte
for (const a of [...enLigne, ...sosiesA]) items[a.id] = a;

(async () => {
  console.log('P · le panneau Leboncoin (vrai background.js, carteListesSite)');
  await essai('P', async () => {
    dit(sosiesV.length === 50, 'P0 50 transactions sosies posées', sosiesV.length);
    const f = faireFond({ src: BG, lignes: { lbc_ventes: { ventes }, lbc_listings: { items, updatedAt: iso(T0) } }, onglets: [{ id: 9, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', status: 'complete' }] });
    f.ctx.compteOngletCapte = async () => ({ p: 'leboncoin', id: MOI });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, { tab: { id: 9, url: 'https://www.leboncoin.fr/compte/part/mes-annonces' } });
    const l = r && r.ventes && Array.isArray(r.ventes.liste) ? r.ventes.liste : null;
    dit(!!l, 'P1 le panneau rend ses ventes', JSON.stringify(r).slice(0, 300));
    if (!l) return;
    const ids = new Set(l.map((x) => x.tx));
    const intrus = sosiesV.filter((v) => ids.has(v.txId) && !(v.isSeller === true && v.account === CPT));
    dit(intrus.length === 0, 'P2 aucun achat, aucun rôle pas su, aucune vente d’un autre compte n’est montré comme vente', intrus.map((v) => v.txId + ':' + v.isSeller).join(','));
    dit(vraies.every((v) => ids.has(v.txId)), 'P3 ses 3 vraies ventes sont montrées');
    const prix = Object.fromEntries(l.map((x) => [x.tx, x.prix]));
    dit(prix[vraies[0].txId] === 58 && prix[vraies[1].txId] === 75 && prix[vraies[2].txId] === 45, 'P4 le prix est en euros (centimes ÷ 100) : 58 · 75 · 45', JSON.stringify(vraies.map((v) => prix[v.txId])));
    dit(l.filter((x) => x.vendue === true).every((x) => vraies.some((v) => v.txId === x.tx)), 'P5 « vendue » seulement pour ses ventes prouvées non annulées');
    const a = r.annonces;
    dit(!!a && a.statuts && a.statuts.en_vente === 8, 'P6 en ligne : 8 (sa liste), jamais 19', a && JSON.stringify(a.statuts));
    const enV = new Set(((a && a.toutes) || []).filter((x) => x.statut === 'en_vente').map((x) => x.id));
    const fauxEnLigne = sosiesA.filter((x) => enV.has(x.id));
    dit(fauxEnLigne.length === 0 && enLigne.every((x) => enV.has(x.id)), 'P7 aucune annonce sortie, en pause, supprimée, vendue ou d’autrui « en vente » ; ses 8 le sont', fauxEnLigne.map((x) => x.id).join(','));
    const st = (id) => (((a && a.toutes) || []).find((x) => x.id === String(id)) || {}).statut;
    dit(st(3270000000) === 'ferme', 'P8 sortie de sa liste complète ⇒ « fermée » (gardée, pas en ligne)', st(3270000000));
    dit(st(3280000001) === 'masque' && st(3280000004) === 'masque' && st(3280000003) === 'masque', 'P9 pause (VRM ou Leboncoin), désactivée ⇒ « masquée »', [st(3280000001), st(3280000004), st(3280000003)].join(','));
    dit(st(vraies[0].itemId) === 'vendu', 'P10 l’annonce de sa vente prouvée ⇒ « vendue », plus « en vente »', st(vraies[0].itemId));
    dit(!(a.toutes || []).some((x) => /^329/.test(x.id)), 'P11 aucune annonce d’un autre vendeur ni sans compte dans SON panneau');
    dit(st(3280000002) === undefined, 'P12 supprimée ⇒ absente du panneau');
  });

  console.log('B · la boîte Leboncoin relue seule (vrai boiteLbcTickUn)');
  await essai('B', async () => {
    const f = faireFond({ src: BG, lignes: {}, onglets: [{ id: 9, url: 'https://www.leboncoin.fr/', status: 'complete' }] });
    if (typeof f.ctx.boiteLbcTickUn !== 'function') { dit(false, 'B0 la boîte se relit seule (boiteLbcTickUn existe)'); return; }
    const alarme = fs.readFileSync(BG, 'utf8').match(/a\.name === 'vrm-relais'\)[^\n]*/);
    dit(!!alarme && /lance\('boitelbc', \(\) => boiteLbcTick\('alarme'\)\)/.test(alarme[0]), 'B0 l’alarme du fond lance la relecture de la boîte');
    let reponse = { ok: true, statut: 200, moi: MOI, convs: [{ conv: 'c0ffee01-0000-4000-8000-000000000001', at: T0 - 60e3, nonLu: true, apercu: 'Bonjour', item: '3309900000', titre: 'Annonce' }, { conv: 'c0ffee02-0000-4000-8000-000000000002', at: T0 - 3600e3, nonLu: false, apercu: 'Merci', item: '', titre: '' }] };
    const lus = []; f.ctx.lbcLecture = async (compte, quoi) => { lus.push([compte, quoi]); return reponse; };
    f.ctx.compteLbcOuvert = async () => MOI;
    f.ctx.serveurReglage = async () => ({ on: false });
    f.ctx.relaisSessionOwner = async () => 'owner-banc';
    f.ctx.lbcSansSessionVrm = async () => false;
    // Comparer-et-échanger de la base, à état (la fausse base des bancs ne sert pas l'insertion `on_conflict`).
    f.ctx.modifierLigneCas = async (id, modifier) => { const d0 = f.lignes[id] ? JSON.parse(JSON.stringify(f.lignes[id])) : null; const n = await modifier(d0); if (n === undefined) return false; f.lignes[id] = n; return true; };
    const robots = []; f.ctx.robotLu = async (...a) => { robots.push(a); return true; };
    const faits = []; f.ctx.noterRobot = async (...a) => { faits.push(a); return null; };
    const r1 = await f.ctx.boiteLbcTickUn('alarme', T0);
    dit(r1 && r1.lu === true && lus.length === 1 && lus[0][1] === 'conversations', 'B1 la liste de ses conversations est relue par SA page (compte de l’onglet)', JSON.stringify(r1));
    const boite = f.lignes.lbc_boite && f.lignes.lbc_boite.conversations;
    dit(!!boite && boite['c0ffee01-0000-4000-8000-000000000001'] && boite['c0ffee01-0000-4000-8000-000000000001'].compte === MOI && boite['c0ffee02-0000-4000-8000-000000000002'], 'B2 elles sont rangées dans lbc_boite au nom de CE compte', JSON.stringify(f.lignes.lbc_boite || null).slice(0, 200));
    dit(robots.length === 1 && robots[0][2] === 'messages' && robots[0][4] === 2, 'B3 le robot dit « messages : 2 (+2) » une fois', JSON.stringify(robots));
    const r2 = await f.ctx.boiteLbcTickUn('alarme', T0 + 60e3);
    dit(r2 && r2.saute === 'pas-encore' && lus.length === 1, 'B4 pas relue avant 20 min (aucune rafale)', JSON.stringify(r2));
    const r3 = await f.ctx.boiteLbcTickUn('forcer', T0 + 25 * 60e3);
    dit(r3 && r3.lu === true && robots.length === 1, 'B5 la même boîte relue à l’identique : le robot se tait', JSON.stringify(robots.length));
    reponse = { ok: false, code: 'forme', forme: ['data:object', 'data.items:array'] };
    const avant = JSON.stringify(f.lignes.lbc_boite);
    const r4 = await f.ctx.boiteLbcTickUn('forcer', T0 + 60 * 60e3);
    dit(r4 && r4.lu === false && JSON.stringify(f.lignes.lbc_boite) === avant, 'B6 une forme inconnue : rien n’est écrit (jamais deviné)', JSON.stringify(r4));
    dit(faits.some((x) => x[0] === 'forme' && x[1] && x[1].s === 'messages' && x[2] === 'leboncoin'), 'B7 … et le robot le dit (« le site a changé »)', JSON.stringify(faits));
    f.ctx.serveurReglage = async () => ({ on: true });
    const r5 = await f.ctx.boiteLbcTickUn('forcer', T0 + 120 * 60e3);
    dit(r5 && r5.saute === 'veille', 'B8 la veille du mode ordinateur allumé fait déjà ce travail : pas de double lecture', JSON.stringify(r5));
  });

  console.log('R · le robot ne dit « vente » que d’une vente prouvée (vrai rangerLbcVentes)');
  await essai('R', async () => {
    const f = faireFond({ src: BG, lignes: { lbc_ventes: { ventes: {} } }, store: { vrmLbcCompte: { v: 2, id: CPT } } });
    const cap = []; f.ctx.annoncerCapte = async (p, c, sorte, its) => { cap.push([sorte, its.map((x) => x.id)]); return null; };
    // Comme en vrai : le DÉTAIL a déjà dit le rôle ; la liste v3 (sans rôle) arrive ensuite.
    const det = [vraies[0], achat(1), inconnue(3)].map((v) => Object.assign({}, v));
    await f.ctx.rangerLbcVentes(det, 'owner-banc');
    const liste = [vraies[0], achat(1), inconnue(3)].map((v) => ({ txId: v.txId, title: v.title, prixListe: v.prixListe, dateVente: v.dateVente, stepStatus: v.stepStatus, account: CPT }));
    cap.length = 0;
    await f.ctx.rangerLbcVentes(liste, 'owner-banc');
    const dits = (s) => cap.filter((x) => x[0] === s).flatMap((x) => x[1]);
    dit(dits('ventes').length === 1 && dits('ventes')[0] === vraies[0].txId, 'R1 « ventes » : seulement sa vente prouvée', JSON.stringify(cap));
    dit(dits('achats').includes(achat(1).txId) && !dits('ventes').includes(achat(1).txId), 'R2 son achat est dit « achat », jamais « vente »');
    dit(!cap.some((x) => x[1].includes(inconnue(3).txId)), 'R3 un rôle pas su (annulé) n’est dit nulle part');
    dit(dits('bordereaux').includes(vraies[0].txId), 'R4 le bordereau de sa vente à envoyer est dit');
  });

  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
