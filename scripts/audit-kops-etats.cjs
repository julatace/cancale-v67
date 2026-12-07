#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-kops-etats — l'ÉTAT EXACT de chaque achat lu sur l'outil de ses comptes d'achat (7 déc., ext. 5.572)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « je veux vraiment que achat annuler en cour etc soit capter que tout soit parfait stp ».
// Règle : src/kopsEtats.js. Récit : docs/passation/2026-12-07-kops-tout-capter.md (§ États).
//   E1  chaque état (en cours, payé, envoyé, en transit, prêt à retirer, livré, terminé, ANNULÉ, remboursé, retour, litige,
//       non réclamé) se lit sur un CHAMP MACHINE : code de l'outil, code Vinted, libellé affiché EXACT
//   E2  jamais d'un libellé libre (un titre « … terminée » ne dit rien) ; inconnu ⇒ « inconnu » + la valeur lue ; « Toutes » ne dit rien
//   E3  les libellés de la page (tiers-forme.js) = la table de l'app (aucune dérive)
//   E4  app : l'état le plus FRAIS gagne — en cours→annulé, annulé→remboursé, prêt à retirer→livré, annulé→rétabli ;
//       une lecture plus ANCIENNE ne recule rien ; les champs d'état passent en bloc
//   E5  extension (vrai background.js) : les mêmes transitions, rangées dans la ligne
//   E6  écran Achats (vrai `etapeAchat` d'App.jsx) : le même vocabulaire que les achats Vinted, chaque état dans son onglet ;
//       annulé / remboursé : visibles dans « Annulées », hors « à retirer », hors dépense (phase « cancelled »)
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE. Valeurs INVENTÉES (dépôt public).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-3333-4333-8444-955566667777';
const LIGNE = `harvest_${OWNER}_achats_tiers_t3`;
// Le jeu : chaque état, par les trois chemins (code de l'outil · code Vinted · libellé exact affiché).
const JEU = [
  ['en_cours', { codeStatut: 'pending' }, null, { statut: 'En cours' }, 'preparation'],
  ['paye', { codeStatut: 'paid' }, { statutCode: 230 }, { statut: 'Payée' }, 'preparation'],
  ['envoye', { codeStatut: 'shipped' }, null, { statut: 'Expédiée' }, 'livraison'],
  ['transit', { codeStatut: 'in_transit' }, null, { statut: 'En transit' }, 'livraison'],
  ['retirer', { codeStatut: 'ready_for_pickup' }, null, { statut: 'Prêt à retirer' }, 'retirer'],
  ['livre', { codeStatut: 'delivered' }, null, { statut: 'Livrée' }, 'valider'],
  ['termine', { codeStatut: 'completed' }, { statutCode: 450 }, { statut: 'Terminée' }, 'terminees'],
  ['annule', { codeStatut: 'cancelled' }, { statutCode: 220 }, { statut: 'Annulée' }, 'annulees'],
  ['rembourse', { codeStatut: 'refunded' }, null, { statut: 'Remboursée' }, 'annulees'],
  ['retour', { codeStatut: 'return_requested' }, { statutCode: 440 }, { statut: 'Retour en cours' }, 'litige'],
  ['litige', { codeStatut: 'dispute' }, { statutCode: 430 }, { statut: 'En litige' }, 'litige'],
  ['non_reclame', { codeStatut: 'not_collected' }, null, { statut: 'Non réclamée' }, 'litige'],
];
const lire = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const T = (min) => new Date(Date.UTC(2026, 11, 7, 10, min)).toISOString();
const rec = (n, etat, extra = {}) => ({ cle: 'tx:' + n, tx: String(n), items: [String(n + 1)], prixC: 2000, devise: 'EUR', nb: 1, via: 'kops', compteId: '41000001', ...etat, ...extra });

async function juger(rac) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const src = path.join(rac, 'src'), ext = path.join(rac, 'vinted-sync-extension');
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?v=' + Math.random());
  const ke = await imp('kopsEtats.js'), ia = await imp('importAchatsCsv.js'), ak = await imp('achatsKops.js'), ac = await imp('achatsColis.js');
  const nr = await import(pathToFileURL(path.join(rac, 'api/_lib/colis-non-retire.js')).href + '?v=' + Math.random());

  // E1 · chaque état, chaque chemin.
  for (const [etat, code, vinted, page] of JEU) {
    const a = ke.etatKops(code), b = vinted ? ke.etatKops(vinted) : null, c = ke.etatKops(page);
    ok(a.etat === etat && a.source === 'outil', `E1 · code de l’outil ${JSON.stringify(code)} ⇒ ${JSON.stringify(a)} (attendu ${etat})`);
    if (b) ok(b.etat === etat && b.source === 'vinted', `E1 · code Vinted ${JSON.stringify(vinted)} ⇒ ${JSON.stringify(b)} (attendu ${etat})`);
    ok(c.etat === etat && c.source === 'page', `E1 · libellé affiché ${JSON.stringify(page)} ⇒ ${JSON.stringify(c)} (attendu ${etat})`);
  }
  ok(ke.etatKops({ statut: 'ready_for_pickup' }).etat === 'retirer' && ke.etatKops({ codeStatut: 'READY-FOR-PICKUP' }).etat === 'retirer', 'E1 · un statut écrit comme un code (ou en majuscules) pas lu');
  ok(ke.etatKops({ codeStatut: 'in_transit', statut: 'Annulée' }).etat === 'transit', 'E1 · le code de l’outil ne passe pas avant le libellé');
  // E2 · jamais d'un libellé libre ; inconnu noté ; « Toutes » neutre.
  for (const libre of ['Nike Air terminée 42', 'Commande annulée par erreur puis relancée', 'Payée et expédiée', 'Le colis est prêt à retirer depuis hier']) {
    const r = ke.etatKops({ statut: libre });
    ok(r.etat === 'inconnu' && r.brut === libre, `E2 · un libellé LIBRE rangé dans un état : ${JSON.stringify(libre)} ⇒ ${JSON.stringify(r)}`);
  }
  ok(ke.etatKops({ codeStatut: 'awaiting_magic' }).etat === 'inconnu' && ke.etatKops({ codeStatut: 'awaiting_magic' }).brut === 'awaiting_magic', 'E2 · un code inconnu pas noté « inconnu » avec sa valeur');
  ok(ke.etatKops({ statutCode: 310 }).etat === 'inconnu', 'E2 · un code Vinted jamais mesuré traduit au hasard');
  ok(ke.etatKops({ groupe: 'Toutes' }).etat === '' && ke.etatKops({ groupe: 'Toutes', statut: 'Annulée' }).etat === 'annule', 'E2 · l’onglet « Toutes » pris pour un état');
  // E3 · la table de la page = celle de l'app.
  const forme = lire(ext, 'tiers-forme.js');
  const m = /const LIBELLES_ETAT = new Set\(\[([\s\S]*?)\]\);/.exec(forme);
  const page = m ? new Set((m[1].match(/'([^']+)'/g) || []).map((x) => x.slice(1, -1))) : new Set();
  const appL = new Set(Object.keys(ke.LIBELLES));
  ok(page.size > 0 && [...page].every((x) => appL.has(x)) && [...appL].every((x) => page.has(x)), 'E3 · les libellés de la page et de l’app divergent : ' + JSON.stringify({ seulementPage: [...page].filter((x) => !appL.has(x)), seulementApp: [...appL].filter((x) => !page.has(x)) }));
  ok(/statut = badgeEtat\(el\)/.test(forme) && !/STATUTS_ECRAN/.test(forme), 'E3 · la page cherche encore un mot dans la phrase de la rangée');

  // E4 · app : le plus frais gagne.
  const suite = (...etapes) => etapes.reduce((acc, [st, t]) => ia.fusionnerRec(acc, rec(9100000101, st, { etatLuLe: t })), null);
  const de = (r) => ke.etatKops(r).etat;
  ok(de(suite([{ codeStatut: 'pending' }, T(1)], [{ codeStatut: 'cancelled' }, T(2)])) === 'annule', 'E4 · en cours → annulé pas suivi');
  ok(de(suite([{ codeStatut: 'cancelled' }, T(2)], [{ codeStatut: 'refunded' }, T(3)])) === 'rembourse', 'E4 · annulé → remboursé pas suivi');
  ok(de(suite([{ codeStatut: 'ready_for_pickup' }, T(1)], [{ codeStatut: 'delivered' }, T(2)])) === 'livre', 'E4 · prêt à retirer → livré pas suivi');
  ok(de(suite([{ codeStatut: 'cancelled' }, T(2)], [{ codeStatut: 'paid' }, T(3)])) === 'paye', 'E4 · un achat rétabli (annulé → payé) reste annulé');
  ok(de(suite([{ codeStatut: 'cancelled' }, T(5)], [{ codeStatut: 'paid' }, T(3)])) === 'annule', 'E4 · une lecture plus ANCIENNE a fait reculer l’état');
  const bloc = suite([{ codeStatut: 'ready_for_pickup', groupe: 'Prêt à retirer' }, T(1)], [{ statut: 'Annulée' }, T(2)]);
  ok(de(bloc) === 'annule' && !bloc.codeStatut && !bloc.groupe, 'E4 · un vieux code / groupe reste collé au statut neuf : ' + JSON.stringify(bloc));
  const sansEtat = suite([{ codeStatut: 'cancelled' }, T(2)], [{}, T(4)]);
  ok(de(sansEtat) === 'annule', 'E4 · une lecture SANS état a effacé l’état');

  // E5 · extension : les mêmes transitions dans la ligne.
  {
    const store = { vrmSession: { access_token: 'j', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } };
    const F = faireFond({ src: path.join(ext, 'background.js'), permis: () => true, permisAccorde: true, store, onglets: [{ id: 41, url: 'https://kops.gg/purchases', status: 'complete' }] });
    const enr = []; F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...l); }; F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr; F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
    F.ctx.chrome.alarms = { create() {}, get: async () => null, clear: async () => true, onAlarm: { addListener() {} } };
    await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
    const S = { id: 'x', tab: { id: 41, url: 'https://kops.gg/purchases' }, frameId: 0, url: 'https://kops.gg/purchases' };
    const envoi = async (etat) => { await new Promise((r) => setTimeout(r, 3)); await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000201', tx: '9100000201', items: ['8100000201'], devise: 'EUR', nb: 1, prixC: 1500, ...etat }], complements: [], comptes: [], ecartes: {}, inconnue: '' }, S); return ((F.lignes[LIGNE] || {}).achats || {})['tx:9100000201'] || {}; };
    const r1 = await envoi({ codeStatut: 'pending', statut: 'En cours' });
    const r2 = await envoi({ statut: 'Annulée' });
    ok(de(r1) === 'en_cours' && de(r2) === 'annule' && !r2.codeStatut && r2.etatLuLe, 'E5 · fond : en cours → annulé pas rangé (ou vieux code collé) : ' + JSON.stringify(r2));
    const r3 = await envoi({ codeStatut: 'refunded' });
    ok(de(r3) === 'rembourse', 'E5 · fond : annulé → remboursé pas rangé : ' + JSON.stringify(r3));
    const r4 = await envoi({ statutCode: 230 });
    ok(de(r4) === 'paye' && r4.statutCode === 230, 'E5 · fond : rétabli (code Vinted 230) pas rangé : ' + JSON.stringify(r4));
    const r5 = await envoi({ titre: 'Paire banc relue' });
    ok(de(r5) === 'paye', 'E5 · fond : une lecture sans état a effacé l’état : ' + JSON.stringify(r5));
    const fus = F.ctx.tiersFusion({ cle: 'tx:1', tx: '91000003', statut: 'Annulée', etatLuLe: T(5) }, { cle: 'tx:1', tx: '91000003', statut: 'Payée', etatLuLe: T(3) });
    ok(fus.statut === 'Annulée', 'E5 · fond : une lecture plus ancienne (autre appareil) a fait reculer l’état : ' + JSON.stringify(fus));
    const relais = lire(ext, 'tiers-relais.js');
    ok(/codeStatut: 's', statutCode: 'n'/.test(relais), 'E5 · le relais jette les champs machine de l’état');
  }

  // E6 · écran Achats : le vrai `etapeAchat`, la catégorie, l'onglet.
  {
    const parser = require('@babel/parser');
    const app = require('./_source-app.cjs').sourceApp(rac);
    const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
    const code = {};
    for (const n of ast.program.body) {
      if (n.type === 'FunctionDeclaration' && ['etapeAchat', 'phaseAchat'].includes(n.id && n.id.name)) code[n.id.name] = app.slice(n.start, n.end);
      if (n.type === 'VariableDeclaration') for (const dd of n.declarations) if (dd.id && ['isAtRelayStatus'].includes(dd.id.name)) code[dd.id.name] = 'const ' + app.slice(dd.start, dd.end) + ';';
    }
    const ctx = vm.createContext({ C: { muted: 'm', warn: 'w', danger: 'd', accent: 'a' }, etatColisNonRetire: nr.etatColisNonRetire, ACHAT_A_RENVOYER: /retour\s*initi|retour\s+en\s+cours|retour\s+demand/i, tusDe: (o) => String((o && o.transaction_user_status) || '').toLowerCase() });
    vm.runInContext(Object.values(code).join('\n') + '\nthis.etapeAchat = etapeAchat; this.phaseAchat = phaseAchat;', ctx);
    for (const [etat, codeE, , , onglet] of JEU) {
      const o = ia.commandeDeRec(rec(9100000301, codeE));
      const e = ctx.etapeAchat(o, o._suiviImporte || null, {});
      const og = ak.ongletAchat({ statut: ac.categorieAchat(e), etape: e, statutVinted: o.status, tus: o.transaction_user_status });
      ok(o._etatKops === etat && og === onglet, `E6 · ${etat} ⇒ onglet ${og} (attendu ${onglet}) · étape ${JSON.stringify(e)} · statut ${JSON.stringify(o.status)}`);
      if (etat === 'annule' || etat === 'rembourse') {
        ok(ctx.phaseAchat(o.status) === 'cancelled' && !(o._suiviImporte && o._suiviImporte.status === 'available'), `E6 · ${etat} compté en dépense ou « à retirer »`);
        ok(ak.compterOnglets([{ onglet: og }]).annulees === 1 && ak.compterOnglets([{ onglet: og }]).toutes === 0, `E6 · ${etat} pas visible dans « Annulées » (ou compté dans « Toutes »)`);
      }
      if (etat === 'retirer') ok(o._suiviImporte && o._suiviImporte.status === 'available', 'E6 · prêt à retirer ne porte pas « disponible »');
    }
    const inc = ia.commandeDeRec(rec(9100000302, { statut: 'Nike Air terminée 42' }));
    const ei = ctx.etapeAchat(inc, null, {});
    ok(inc._etatKops === 'inconnu' && inc._etatBrut === 'Nike Air terminée 42' && ei.inconnu === true && ei.label === 'État inconnu' && ei.brut === 'Nike Air terminée 42' && ak.ongletAchat({ statut: ac.categorieAchat(ei), etape: ei }) === 'averifier', 'E6 · un état inconnu rangé ailleurs que « À vérifier » : ' + JSON.stringify([inc, ei]));
    const vint = ia.commandeDeRec({ cle: 'tx:7400000001', tx: '7400000001', items: [], prixC: 100, groupe: 'Litige', nb: 1 });
    ok(!vint._etatKops && ctx.etapeAchat(vint, null, {}).inconnu === true, 'E6 · un fichier d’un AUTRE outil (sans « via ») passe par la table de l’outil');
  }
  return ko;
}

const MUTATIONS = [
  ['app : libellé cherché dans la phrase', 'src/kopsEtats.js', "    const l = normLibelle(r[k]); if (l && LIBELLES[l]) return { etat: LIBELLES[l], source: 'page', brut: l };", "    const l = normLibelle(r[k]); const t = Object.keys(LIBELLES).find((x) => l.includes(x)); if (t) return { etat: LIBELLES[t], source: 'page', brut: l };"],
  ['app : code Vinted inconnu traduit', 'src/kopsEtats.js', "  if (n === 220 || n >= 500) return 'annule';\n  return '';", "  if (n === 220 || n >= 500) return 'annule';\n  return 'paye';"],
  ['app : « Toutes » pris pour un état', 'src/kopsEtats.js', "  ...T('en_cours', ['en cours',", "  ...T('en_cours', ['toutes', 'en cours',"],
  ['app : rang au lieu du plus frais', 'src/importAchatsCsv.js', '  if (ancien.via || neuf.via || (ancien.etatLuLe && neuf.etatLuLe)) {', '  if (false) {'],
  ['app : le neuf gagne toujours', 'src/kopsEtats.js', "  if (Number.isFinite(a) && Number.isFinite(n)) return n >= a ? 'neuf' : 'ancien';", "  if (Number.isFinite(a) && Number.isFinite(n)) return 'neuf';"],
  ['app : champs d’état pas en bloc', 'src/importAchatsCsv.js', '    if (frais && porteEtat(neuf)) for (const k of CHAMPS_STATUT) delete out[k];', ''],
  ['app : l’écran ignore l’état lu', 'src/importAchatsCsv.js', "    status: ek && ek.etat ? (PHRASE_ETAT[ek.etat] || '') : statutTexte(rec),", '    status: statutTexte(rec),'],
  ['app : litige sans onglet', 'src/App.jsx', "  if (o._etatKops === 'litige') return { label: 'Litige', step: 1, color: C.warn, retour: true, litige: true };\n", ''],
  ['app : inconnu rangé au hasard', 'src/App.jsx', "  if (o._etatKops === 'inconnu') return { label: 'État inconnu', step: 1, color: C.muted, inconnu: true, brut: o._etatBrut || '' };\n", ''],
  ['fond : rang au lieu du plus frais', 'vinted-sync-extension/background.js', '  const etatNeuf = tiersPorteEtat(neuf) && (tiersPlusFrais(ancien, neuf) || !tiersPorteEtat(ancien));', '  const etatNeuf = tiersPorteEtat(neuf) && tiersRang(neuf) >= tiersRang(ancien);'],
  ['fond : une lecture ancienne gagne', 'vinted-sync-extension/background.js', '  if (Number.isFinite(a) && Number.isFinite(n)) return n >= a;', '  if (Number.isFinite(a) && Number.isFinite(n)) return true;'],
  ['fond : code de l’outil jeté', 'vinted-sync-extension/background.js', "const TIERS_TXT = { titre: 200, compte: 40, role: 12, photo: 600, formulation: 160, statut: 80, groupe: 60, codeStatut: 40,", "const TIERS_TXT = { titre: 200, compte: 40, role: 12, photo: 600, formulation: 160, statut: 80, groupe: 60,"],
  ['page : un libellé de plus que l’app', 'vinted-sync-extension/tiers-forme.js', "  const LIBELLES_ETAT = new Set(['en cours',", "  const LIBELLES_ETAT = new Set(['termin', 'en cours',"],
];

(async () => {
  let ko;
  try { ko = await juger(RACINE); } catch (e) { ko = ['exception : ' + (e && e.stack || e)]; }
  if (ko.length) { console.log('✗ audit-kops-etats'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-kops-etats : 12 états lus sur un champ machine (code de l’outil, code Vinted, libellé exact), jamais d’un libellé libre, l’état le plus frais gagne (app et extension), même vocabulaire que les achats Vinted, annulés visibles hors dépense et hors « à retirer »');
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0;
  for (const [nom, f, a, b] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'kops-etats-'));
    try {
      for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'vinted-sync-extension'));
      for (const x of ['background.js', 'tiers-forme.js', 'tiers-relais.js']) fs.copyFileSync(path.join(RACINE, 'vinted-sync-extension', x), path.join(tmp, 'vinted-sync-extension', x));
      fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
      const cible = path.join(tmp, f);
      const s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(a)) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      fs.writeFileSync(cible, s.replace(a, b));
      let k; try { k = await juger(tmp); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 110) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === MUTATIONS.length ? `✓ ${rouges}/${MUTATIONS.length} mutations rouges` : `✗ ${rouges}/${MUTATIONS.length} mutations rouges`);
  if (rouges !== MUTATIONS.length) process.exit(1);
})().catch((e) => { console.log('✗ audit-kops-etats : ' + (e && e.stack || e)); process.exit(1); });
