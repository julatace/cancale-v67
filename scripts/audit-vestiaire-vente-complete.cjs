// (9 déc., Julien : un sac vendu sur Vestiaire — « que ça puisse capter parfaitement Vestiaire Collective… je veux que ça
// s'affiche en pop-up quand j'ouvre VRM… le bordereau dans l'application, dans les ventes ») La chaîne COMPLÈTE d'une vente
// Vestiaire, jugée sur des ventes INVENTÉES à la FORME mesurée de `vc_ventes` (clés : productId, ref, titre, etat, sources[],
// etapesVc, bordereau{id,at}, premiereVue, date…) — aucune donnée réelle ici.
//   A. règles pures de l'app (src/venteArrivee.js + api/_lib/vestiaire-regle.js) :
//      · 50 ventes au MÊME titre ⇒ 50 entrées distinctes, chacune son N° par SON productId ; jamais un titre ne relie ;
//      · sans preuve (frise seule, sans identifiant, annulée) ⇒ jamais montrée « vendue » ;
//      · montrée UNE fois (mémo par identité), l'animation la première fois seulement ;
//   B. la veille de l'extension 5.590.0, sur le VRAI background.js (scripts/_fond-vm.cjs) :
//      · l'adresse de la frise ne change que `product`, un autre hôte est refusé ;
//      · sans modèle appris de la page ⇒ rien n'est envoyé ; avec ⇒ listes puis frises des ventes EN COURS ;
//      · 20 min entre deux veilles ; un 429 pose la pause Vestiaire ;
//   C. le branchement : feuille montée, mémo synchronisé, mémo écrit à l'ouverture.
//
//   node scripts/audit-vestiaire-vente-complete.cjs            → le contrôle
//   node scripts/audit-vestiaire-vente-complete.cjs --prouve   → chaque règle réaffaiblie dans une copie : rouge exigé (§6.1)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const BG = process.env.VRM_BG || path.join(R, 'vinted-sync-extension', 'background.js');

if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-gardien.cjs');
  const BG_VRAI = path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
  process.env.VRM_BG = BG_VRAI;
  const MUT = [
    ['identité par le titre', 'src/venteArrivee.js', 'const id = String(v.productId);', 'const id = String(v.titre || v.productId);'],
    ['vendue sans source de preuve', 'api/_lib/vestiaire-regle.js', '  if (!src.some((s) => SOURCES_PREUVE_VC.includes(s))) return false;\n', ''],
    ['annulée montrée vendue', 'api/_lib/vestiaire-regle.js', '  return !vcVenteAnnulee(v);\n}', '  return true;\n}'],
    ['sans identifiant montrée', 'api/_lib/vestiaire-regle.js', "if (!objet(v) || !/^\\d{3,15}$/.test(String(v.productId == null ? '' : v.productId))) return false;", 'if (!objet(v)) return false;'],
    ['montrée deux fois', 'src/venteArrivee.js', 'if (deja.has(cle) || memo[cle]) continue;', 'if (deja.has(cle)) continue;'],
    ['animation rejouée', 'src/venteArrivee.js', "const a = Number(base._anim) > 0 ? Number(base._anim) : (anim ? maintenant : 0);", 'const a = 0;'],
    ['mémo pas écrit à l’ouverture', 'src/ecrans/VenteArrivee.jsx', 'try { save(CLE_VENTES_MONTREES, marquerMontrees(', 'try { (() => {})(CLE_VENTES_MONTREES, marquerMontrees('],
    ['mémo pas synchronisé', 'src/App.jsx', "'vrm_ventes_montrees'", "'vrm_ventes_montrees_local'"],
  ];
  let ok = prouver(__filename, MUT, R);
  // Les mutations de l'extension : le fichier réaffaibli dans un dossier temporaire, l'audit relancé dessus (VRM_BG).
  const MUT_BG = [
    ['frise : autre hôte accepté', "!/^apiv2\\.vestiairecollective\\.com$/i.test(u.hostname) || !/\\/contents", '!/\\/contents'],
    ['frise : vente finie relue', "deja.has(pid) || VC_ETAT_FINI.test(String((v && v.etat) || ''))", 'deja.has(pid)'],
    ['veille sans attendre 20 min', 'if (Number(e.faitAt) > 0 && maintenant - Number(e.faitAt) < VC_VEILLE_MS) return \'recent\';', ''],
    ['429 sans pause', "if (r && [401, 403, 429].includes(Number(r.statut))) { await poserPauseVc(r.statut); noterDiag('vc_veille_refus'); return 'refus'; }", ''],
    ['veille sans modèle', "if (!listes.length) { noterDiag('vc_veille_sans_modele'); return 'sans-modele'; }", "if (!listes.length) listes.push('https://apiv2.vestiairecollective.com/ots/sales');"],
    ['autre compte accepté', "if ((await compteVcOnglet(tabId)) !== compte) return 'autre-compte';", ''],
  ];
  const src = fs.readFileSync(BG_VRAI, 'utf8');
  let tues = 0;
  for (const [nom, de, vers] of MUT_BG) {
    if (!src.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable dans background.js`); ok = false; continue; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mutbg-'));
    try {
      const f = path.join(tmp, 'background.js'); fs.writeFileSync(f, src.replace(de, vers));
      const r = spawnSync('node', [__filename], { encoding: 'utf8', env: { ...process.env, VRM_BG: f } });
      const rouges = ((r.stdout || '').match(/^❌/mg) || []).length;
      console.log(`${rouges ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${rouges ? '' : ' — LA MUTATION SURVIT'}`);
      if (rouges) tues++; else ok = false;
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(`\n${tues}/${MUT_BG.length} mutations de l'extension tuées`);
  process.exit(ok ? 0 : 1);
}

let rouges = 0;
const dit = (ok, quoi, detail = '') => { console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) rouges++; };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

const H = 3600000;
const MAINTENANT = Date.parse('2026-12-09T12:00:00Z');
const iso = (ms) => new Date(ms).toISOString();
// Une vente à la forme mesurée de `vc_ventes.ventes[productId]` (valeurs inventées).
const vente = (pid, o = {}) => ({
  productId: String(pid), ref: '', titre: 'Sac en cuir noir', etat: 'IN_PROGRESS', statutVc: 'IN_PROGRESS', compte: '9000001',
  sources: ['ventes'], etapesVc: { sellerSale: 'done', sellerShipment: 'todo' }, premiereVue: iso(MAINTENANT - 2 * H),
  montant: { valeur: 120, devise: 'EUR', cle: 'price' }, prixVente: 150, aExpedier: true, ...o,
});

(async () => {
  const imp = async (f) => { try { return await import('file://' + path.join(R, f)); } catch (e) { dit(false, `${f} se charge`, e.message.split('\n')[0]); return null; } };
  const VA = await imp('src/venteArrivee.js');
  const VC = await imp('api/_lib/vestiaire-regle.js');

  // ── A. Les règles pures ───────────────────────────────────────────────────────────────────────────────────────────
  if (VA && VC && typeof VC.venteVcProuvee === 'function') {
    const { ventesAMontrer, marquerMontrees, animationDejaVue } = VA;
    // 50 ventes au même titre : 50 entrées, chacune SA clé.
    const cinquante = Array.from({ length: 50 }, (_, i) => vente(70000000 + i, { premiereVue: iso(MAINTENANT - (i + 1) * 60000) }));
    const l50 = ventesAMontrer(cinquante, {}, { maintenant: MAINTENANT });
    dit(l50.length === 50 && new Set(l50.map((x) => x.cle)).size === 50, '50 ventes au même titre ⇒ 50 entrées distinctes (identité = productId)', `rendu ${l50.length}`);
    dit(l50.every((x) => x.cle === 'vestiaire:' + x.v.productId), 'chaque entrée porte la clé de SON productId');
    // Une vente déjà montrée ne cache pas sa jumelle au même titre.
    const memo1 = marquerMontrees({}, ['vestiaire:70000000'], MAINTENANT);
    const apres = ventesAMontrer(cinquante, memo1, { maintenant: MAINTENANT });
    dit(apres.length === 49 && !apres.some((x) => x.id === '70000000'), 'une vente montrée ne cache pas ses 49 jumelles au même titre', `rendu ${apres.length}`);
    // Le N° : par SON identifiant, jamais par le titre.
    const liens = { 70000003: '42' };
    dit(VC.numVcVente(cinquante[3], liens, {}) === '42', 'N° relié par le productId');
    const nums = cinquante.filter((_, i) => i !== 3).map((v) => VC.numVcVente(v, liens, {}));
    dit(nums.every((n) => n !== '42'), 'les 49 autres au même titre ne reçoivent JAMAIS ce N°', nums.find((n) => n === '42') || '');
    dit(VC.numVcVente({ titre: 'Sac en cuir noir' }, { 'Sac en cuir noir': '42' }, {}) === '', 'une vente sans identifiant n’est reliée par aucun titre');

    // Sans preuve ⇒ pas montrée vendue.
    const sansPreuve = [
      ['frise seule (source « suivi »)', vente(71000001, { sources: ['suivi'] })],
      ['aucune source', vente(71000002, { sources: [] })],
      ['sans identifiant', vente('', { productId: '' })],
      ['identifiant inventé (titre)', vente(0, { productId: 'Sac en cuir noir' })],
      ['annulée', vente(71000003, { etat: 'CANCELLED', statutVc: 'CANCELLED', aExpedier: false, etapesVc: { sellerSale: 'done' } })],
    ];
    for (const [nom, v] of sansPreuve) {
      dit(!VC.venteVcProuvee(v) && ventesAMontrer([v], {}, { maintenant: MAINTENANT }).length === 0, `${nom} ⇒ jamais « vendue », jamais montrée`);
    }
    dit(VC.venteVcProuvee(vente(71000004)) && VC.venteVcProuvee(vente(71000005, { sources: ['a-expedier'] })), 'lue dans « Mes ventes » ou « à expédier » ⇒ prouvée');
    // Vieille ou sans date : pas montrée.
    dit(ventesAMontrer([vente(72000001, { premiereVue: iso(MAINTENANT - 30 * 24 * H) })], {}, { maintenant: MAINTENANT }).length === 0, 'vente d’il y a un mois ⇒ pas de pop-up');
    dit(ventesAMontrer([vente(72000002, { premiereVue: '' })], {}, { maintenant: MAINTENANT }).length === 0, 'vente sans aucune date ⇒ pas montrée (« pas su »)');

    // Une seule fois, et l'animation la première fois seulement.
    const une = [vente(73000001)];
    const l1 = ventesAMontrer(une, {}, { maintenant: MAINTENANT });
    const m1 = marquerMontrees({}, l1.map((x) => x.cle), MAINTENANT, { anim: true });
    dit(l1.length === 1 && ventesAMontrer(une, m1, { maintenant: MAINTENANT + H }).length === 0, 'pop-up une seule fois (mémo par identité)');
    dit(!animationDejaVue({}) && animationDejaVue(m1), 'animation : la première fois, notée ensuite');
    const m2 = marquerMontrees(m1, ['vestiaire:73000002'], MAINTENANT + 5 * H, { anim: true });
    dit(m2._anim === m1._anim && animationDejaVue(m2), 'l’animation ne se réarme jamais');
    const plein = {}; for (let i = 0; i < 400; i++) plein['vestiaire:' + (80000000 + i)] = MAINTENANT - i * 1000;
    const mPlein = marquerMontrees({ ...plein, _anim: 5 }, ['vestiaire:1234'], MAINTENANT);
    dit(Object.keys(mPlein).length <= 301 && mPlein._anim === 5 && mPlein['vestiaire:1234'] === MAINTENANT, 'mémo borné, la plus récente gardée, _anim gardé');
  } else if (VA && VC) dit(false, 'venteVcProuvee existe (la règle de preuve partagée)');

  // ── B. La veille, sur le vrai background.js ──────────────────────────────────────────────────────────────────────────
  if (!fs.existsSync(BG)) dit(false, 'background.js trouvé', BG);
  else {
    const { faireFond } = require('./_fond-vm.cjs');
    const fond = (store = {}) => {
      const f = faireFond({ src: BG, store, onglets: [{ id: 7, url: 'https://fr.vestiairecollective.com/', status: 'complete' }] });
      const appels = []; const pauses = [];
      f.ctx.sansSessionPourEcrire = async () => false;
      f.ctx.pauseVc = async () => false;
      f.ctx.compteVcOnglet = async () => '9000001';
      f.ctx.poserPauseVc = async (s) => { pauses.push(s); };
      f.ctx.compterLecture = async () => ({ ok: true });
      f.reponses = {};
      f.ctx.ordreVeilleVc = async (tabId, compte, quoi, url) => { appels.push({ quoi, url }); const r = f.reponses[quoi]; return typeof r === 'function' ? r(url) : r; };
      return Object.assign(f, { appels, pauses });
    };
    const f0 = fond();
    const urlSuiviVc = f0.ctx.urlSuiviVc, candidatsSuiviVc = f0.ctx.candidatsSuiviVc;
    if (typeof urlSuiviVc !== 'function' || typeof f0.ctx.veilleVentesVcUn !== 'function') dit(false, 'la veille des ventes existe dans background.js (5.590.0)');
    else {
      const MOD = 'https://apiv2.vestiairecollective.com/contents/timeline/seller?product=11111&version=3&dataVersion=2&isoCountry=FR&x-siteid=1';
      const u = urlSuiviVc(MOD, '72000009');
      const a = new URL(MOD), b = u ? new URL(u) : null;
      dit(!!b && b.searchParams.get('product') === '72000009' && [...a.searchParams.keys()].every((k) => k === 'product' || a.searchParams.get(k) === b.searchParams.get(k)) && a.pathname === b.pathname, 'frise : seul `product` change');
      dit(urlSuiviVc(MOD.replace('apiv2.vestiairecollective.com', 'apiv2.exemple.test'), '72000009') === null, 'frise : un autre hôte est refusé');
      dit(urlSuiviVc(MOD, 'Sac en cuir noir') === null, 'frise : un titre n’est pas un identifiant');
      const cands = candidatsSuiviVc([{ productId: '1001', etat: 'IN_PROGRESS' }, { productId: '1002', etat: 'CANCELLED' }, { productId: '1003', etat: 'COMPLETED' }, { productId: '1004', etat: 'IN_PROGRESS' }, { productId: '1001', etat: 'IN_PROGRESS' }], { 1004: MAINTENANT - H }, MAINTENANT);
      dit(JSON.stringify(cands) === '["1001"]', 'frise relue : en cours seulement, pas relue depuis 6 h, une fois', JSON.stringify(cands));

      // Sans modèle appris : rien n'est envoyé.
      const r0 = await f0.ctx.veilleVentesVcUn(7, '9000001', { maintenant: MAINTENANT });
      dit(r0 === 'sans-modele' && f0.appels.length === 0, 'sans modèle appris de la page ⇒ aucune requête', `${r0} / ${f0.appels.length}`);
      // Avec les modèles : listes, puis frise de la vente en cours.
      const LISTE = 'https://apiv2.vestiairecollective.com/ots/sales?status=ACTION_NEEDED&isoCountry=FR&x-siteid=1';
      const f1 = fond();
      dit(await f1.ctx.noterModeleVeilleVc('9000001', 'ventes', LISTE), 'modèle « ventes » rangé');
      dit(await f1.ctx.noterModeleVeilleVc('9000001', 'suivi', MOD), 'modèle « suivi » rangé');
      dit(!(await f1.ctx.noterModeleVeilleVc('9000001', 'ventes', 'https://apiv2.exemple.test/ots/sales')), 'modèle d’un autre hôte refusé');
      f1.reponses.ventes = { ok: true, statut: 200, ventes: [{ productId: '74000001', etat: 'IN_PROGRESS' }, { productId: '74000002', etat: 'CANCELLED' }] };
      f1.reponses.suivi = { ok: true, statut: 200 };
      const r1 = await f1.ctx.veilleVentesVcUn(7, '9000001', { maintenant: MAINTENANT });
      const suivis = f1.appels.filter((x) => x.quoi === 'suivi').map((x) => new URL(x.url).searchParams.get('product'));
      dit(r1 === 'fait' && f1.appels[0] && f1.appels[0].quoi === 'ventes' && f1.appels[0].url === LISTE, 'la liste relue est EXACTEMENT celle de la page', `${r1}`);
      dit(JSON.stringify(suivis) === '["74000001"]', 'la frise (le bordereau) de la vente EN COURS seulement', JSON.stringify(suivis));
      // 20 min.
      const n1 = f1.appels.length;
      const r2 = await f1.ctx.veilleVentesVcUn(7, '9000001', { maintenant: MAINTENANT + 5 * 60000 });
      dit(r2 === 'recent' && f1.appels.length === n1, 'pas deux veilles en 20 min', `${r2}`);
      const r3 = await f1.ctx.veilleVentesVcUn(7, '9000001', { maintenant: MAINTENANT + 25 * 60000 });
      dit(r3 === 'fait' && f1.appels.filter((x) => x.quoi === 'suivi').length === 1, 'après 20 min : relue, frise pas relue avant 6 h', `${r3}`);
      // Un autre compte dans l'onglet.
      const r4 = await f1.ctx.veilleVentesVcUn(7, '9000002', { maintenant: MAINTENANT + 50 * 60000 });
      dit(r4 === 'autre-compte', 'jamais au nom d’un autre compte que celui de l’onglet', `${r4}`);
      // 429 ⇒ pause.
      const f2 = fond();
      await f2.ctx.noterModeleVeilleVc('9000001', 'ventes', LISTE);
      f2.reponses.ventes = { ok: false, statut: 429 };
      const r5 = await f2.ctx.veilleVentesVcUn(7, '9000001', { maintenant: MAINTENANT });
      dit(r5 === 'refus' && f2.pauses.includes(429), '429 de Vestiaire ⇒ pause posée, rien d’autre', `${r5} / ${JSON.stringify(f2.pauses)}`);
    }
  }

  // ── C. Le branchement ───────────────────────────────────────────────────────────────────────────────────────────────
  const app = lire('src/App.jsx'), jsx = lire('src/ecrans/VenteArrivee.jsx'), vt = lire('src/ecrans/VentesToutes.jsx');
  const sync = (app.match(/const SYNC_KEYS\s*=\s*\[[\s\S]*?\];/) || [''])[0];
  dit(/'vrm_ventes_montrees'/.test(sync), 'le mémo des ventes montrées est synchronisé (vue sur un appareil, vue partout)');
  dit(/<VenteArriveeCoque\s*\/>/.test(app) && /aLaDemandeDiscret\(\(\) => import\('\.\/ecrans\/VenteArrivee\.jsx'\)\)/.test(app), 'la feuille est montée, chargée à la demande');
  dit(/save\(CLE_VENTES_MONTREES, marquerMontrees\(/.test(jsx), 'le mémo est écrit à l’ouverture de la feuille');
  dit(/isCloudReady\(\)/.test(jsx) && /onCloudReady\(/.test(jsx), 'le mémo n’est lu qu’une fois le nuage chargé');
  dit(!/@keyframes\s+n-va|\.n-va[^{]*\{[^}]*animation\s*:\s*(?!none)/.test(lire('src/natif/v4.css')), 'aucune animation (13 déc., plus aucune animation)');
  dit(/<BoutonImprimerVc\b/.test(vt) && /data-toutes-bordereau/.test(vt), 'le bordereau s’imprime depuis la vente (Ventes → Toutes)');

  console.log(`\n${rouges ? `❌ ${rouges} rouge(s)` : '✅ tout est vert'}`);
  process.exit(rouges ? 1 : 0);
})();
