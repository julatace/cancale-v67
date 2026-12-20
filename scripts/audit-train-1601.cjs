#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  #1601 DANS LE TRAIN D'EXTENSION 5.502.0 (3 déc.) — ce qui en est SERVI, jugé sur le VRAI code
// ════════════════════════════════════════════════════════════════════════════
//  A. AUCUNE IA dans l'extension (CLAUDE.md §2.9, 28 nov. : « je ne veux pas avoir à mettre de clé, ni pour moi ni pour les
//     utilisateurs ») : la partie `favorisia` de #1601 (message aux favoris écrit par la clé du vendeur, route serveur
//     `mode=favoris-ia`) est RETIRÉE — A1 rien ne la demande, A2 le message part de SES modèles comme avant.
//  B. `verseLe` — la date de versement Vestiaire, de la page (vrai vc-inject.js) au relais (vrai vc.js) au fond (vrai
//     background.js) : posée seulement quand la frise dit le paiement FAIT, gardée d'une lecture à l'autre (frise sans elle,
//     liste des ventes relue), jamais effacée par un vide.
//  C. Le compteur `lecture_orders_{sold|purchased}_{404|410}` remis À CÔTÉ de `dernierStatut` (5.485) : les DEUX
//     comportements — C1 la clé exacte par famille et par code, rien pour un autre chemin ou un autre code ; C2 la lecture
//     par la page relève le 404/410 ET garde `dernierStatut` (la pause « absente » de la 5.485) ; C3 les deux autres chemins
//     (`vintedGet`, `vintedGetCookie`) comptent aussi.
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (main d'avant : rouge) ; `--prouve` joue chaque mutation (chacune
//  doit rendre l'audit rouge). Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const VC = require('./_vc-vente-orion.cjs');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // L'IA des favoris remise (la route serveur appelée).
  'ia-remise': [`${EXT}/background.js`, "async function noterChoixFavori(uid, body, conv, version, offreFaite) {", "const FAV_IA_API = 'https://vrm.center/api/compte?mode=favoris-ia';\nasync function noterChoixFavori(uid, body, conv, version, offreFaite) {"],
  // Le compteur ne note plus rien.
  'compteur-muet': [`${EXT}/background.js`, "function noterCasseCommandes(chemin, status) { const k = cleCasseCommandes(chemin, status); if (k) noterDiag(k); return k; }", "function noterCasseCommandes(chemin, status) { return null; }"],
  // Le 410 oublié.
  'compteur-sans-410': [`${EXT}/background.js`, "  if (s !== 404 && s !== 410) return null;", "  if (s !== 404) return null;"],
  // La page ne relève plus la casse.
  'page-sans-casse': [`${EXT}/background.js`, "if (o && Array.isArray(o.casse)) for (const c of o.casse) if (Array.isArray(c)) noterCasseCommandes(c[0], c[1]);", ""],
  // `dernierStatut` de la 5.485 perdu.
  'sans-dernier-statut': [`${EXT}/background.js`, "            dernierStatut = (r && Number(r.status)) || 0;\n", ""],
  // La date de versement posée même quand le paiement n'est pas fait.
  'verse-sans-done': [`${EXT}/vc-inject.js`, "st.sellerPayment.status === 'done' && typeof", "typeof"],
  // Le relais ne la passe plus.
  'verse-pas-relayee': [`${EXT}/vc.js`, " verseLe: typeof d.verseLe === 'string' ? d.verseLe.slice(0, 40) : '',", ""],
  // Une frise sans elle l'efface.
  'verse-effacee': [`${EXT}/background.js`, "...(verseLeVc(m.verseLe) || verseLeVc(prev.verseLe) ? { verseLe: verseLeVc(m.verseLe) || verseLeVc(prev.verseLe) } : {}),", "verseLe: verseLeVc(m.verseLe),"],
  // La liste des ventes relue l'efface.
  'verse-perdue-liste': [`${EXT}/background.js`, " ...(verseLeVc(prev.verseLe) ? { verseLe: verseLeVc(prev.verseLe) } : {}),", ""],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m, ...(arg('--racine') ? ['--racine', arg('--racine')] : [])], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ [ABC]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + [...new Set((r.stdout || '').match(/❌ [ABC]\d+/g) || [])].join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'ext1601-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); let s = fs.readFileSync(f, 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  s = s.split(M[1]).join(M[2]);
  fs.writeFileSync(f, s);
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
const BG = path.join(RACINE, EXT, 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const court = (r) => JSON.stringify(r && (r.json || r.erreur)).slice(0, 300);


// ── A. Aucune IA (§2.9) ───────────────────────────────────────────────────
async function partieA() {
  console.log('\nA. Aucune IA dans l’extension (§2.9)');
  const src = fs.readFileSync(BG, 'utf8').replace(/\/\/[^\n]*/g, '');
  dit(!/mode=favoris-ia|FAV_IA_API|messageFavoriIa|versionFavoriIa/.test(src), 'A1 aucune demande à une IA (ni route `favoris-ia`, ni clé) dans le fond');
  const f = faireFond({ src: BG });
  dit(typeof f.ctx.choixMessageFavori === 'function' && typeof f.ctx.versionFavoriIa === 'undefined', 'A2 le message des favoris vient de SES modèles (`choixMessageFavori`), sans raccord à une IA');
}

// ── C. Le compteur des commandes, à côté de `dernierStatut` ───────────────
async function partieC() {
  console.log('\nC. La liste des commandes en 404/410 comptée, la pause de la 5.485 gardée');
  const f = faireFond({ src: BG });
  const k = f.ctx.cleCasseCommandes;
  dit(typeof k === 'function' && k('/api/v2/my_orders?type=sold&status=all&per_page=20&page=1', 404) === 'lecture_orders_sold_404'
    && k('/api/v2/my_orders?page=2&type=purchased', 410) === 'lecture_orders_purchased_410', 'C1 la clé dit la famille et le code (ventes 404, achats 410)', String(k && k('/api/v2/my_orders?type=sold', 404)));
  dit(k && k('/api/v2/my_orders?type=sold', 200) === null && k('/api/v2/my_orders?type=sold', 500) === null && k('/api/v2/items/1', 404) === null && k('/api/v2/my_orders?type=autre', 404) === null,
    'C1 rien pour un autre code, un autre chemin, une autre famille');
  const notes = [];
  const vieux = f.ctx.noterDiag; f.ctx.noterDiag = async (c) => { notes.push(c); };
  try { vm.runInContext('noterCasseCommandes("/api/v2/my_orders?type=purchased&page=1", 404)', f.ctx); } catch (_) {}
  f.ctx.noterDiag = vieux;
  dit(notes.includes('lecture_orders_purchased_404'), 'C1 le compteur est posé (`noterDiag`)', JSON.stringify(notes));
  const src = fs.readFileSync(BG, 'utf8');
  const i = src.indexOf('let dernierStatut = 0;'); const bloc = i >= 0 ? src.slice(i, i + 26000) : '';   // 20000 (7 déc.) : la lecture par la page a grandi sur main ; 26000 (19 déc., 5.719 : la reprise des commandes)
  dit(/dernierStatut = \(r && Number\(r\.status\)\) \|\| 0;/.test(bloc) && /pg === 1 && dernierStatut === 404\) fin\[type\] = 'absente'/.test(bloc), 'C2 `dernierStatut` (5.485) toujours là : 404 de la 1re page ⇒ « absente »');
  dit(/casse\.push\(\[p, r\.status\]\)/.test(bloc) && /casse: casse\.slice\(0, 4\)/.test(bloc) && /Array\.isArray\(o\.casse\)\) for \(const c of o\.casse\)[^\n]*noterCasseCommandes\(c\[0\], c\[1\]\)/.test(src),
    'C2 la lecture par la page relève le 404/410 et le fond le compte');
  const nb = (src.match(/noterCasseCommandes\(endpoint, res\.status\)/g) || []).length;
  dit(nb === 2, 'C3 `vintedGet` et `vintedGetCookie` comptent aussi', String(nb));
}

// ── B. La date de versement Vestiaire, de la page au fond ───────────────────
const F = { src: BG, inject: path.join(RACINE, EXT, 'vc-inject.js'), relais: path.join(RACINE, EXT, 'vc.js') };
const URL_TL = (pid) => `${VC.API}/contents/timeline/seller?product=${pid}&version=3`;
const frise = ({ paiement = 'done', date = '1er décembre 2026', sansDate = false } = {}) => ({ data: { status: paiement === 'done' ? 'completed' : 'shipmentInProgress', header: { date: '28 novembre 2026' },
  steps: { sellerShipment: { status: 'done', shipmentDetails: { chosenCarrier: { carrierName: 'Transporteur Inventé' }, trackingNumber: 'XW000000002JF' } },
    sellerPayment: Object.assign({ status: paiement }, sansDate ? {} : { displayDate: date, estimatedDisplayDate: '30 novembre 2026' }) } } });
async function partieB() {
  console.log('\nB. La date de versement Vestiaire');
  const S = VC.systeme(F, { next: VC.nextData() });
  await S.p.charge();
  const pid = VC.ART;
  const posts1 = await S.p.demande(URL_TL(pid), frise({ paiement: 'upcoming' })); await attendre(80);
  const t1 = posts1.find((y) => y.kind === 'vctimeline');
  const v1 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(t1 && !t1.verseLe && v1.paiementEstime === '28 novembre 2026' && !v1.verseLe, 'B1 paiement pas encore fait ⇒ aucune date de versement (l’estimation reste à part)', JSON.stringify({ t: t1 && t1.verseLe, v: v1.verseLe, e: v1.paiementEstime }));
  const posts2 = await S.p.demande(URL_TL(pid), frise({ paiement: 'done', date: '1er décembre 2026' })); await attendre(80);
  const t2 = posts2.find((y) => y.kind === 'vctimeline');
  const v2 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(t2 && t2.verseLe === '1er décembre 2026', 'B2 la page (vc-inject.js) lit la date du paiement FAIT, telle quelle', JSON.stringify(t2 && t2.verseLe));
  dit(v2.verseLe === '1er décembre 2026' && v2.paiementEstime, 'B2 le relais (vc.js) la passe et le fond l’écrit sur la vente, à côté de `paiementEstime`', JSON.stringify({ verseLe: v2.verseLe, est: v2.paiementEstime }));
  await S.p.demande(URL_TL(pid), frise({ paiement: 'done', sansDate: true })); await attendre(80);
  const v3 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(v3.verseLe === '1er décembre 2026', 'B3 une frise relue sans la date ne l’efface pas', JSON.stringify(v3.verseLe));
  // La liste des ventes relue (« Mes ventes ») : la vente réécrite garde la date.
  S.p.servir('GET', VC.URL_VENTES, VC.repVentes([VC.venteOts(pid, { status: 'COMPLETED' })]));
  await S.p.demande(VC.URL_VENTES, VC.repVentes([VC.venteOts(pid, { status: 'COMPLETED' })])); await attendre(150);
  const v4 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(v4.verseLe === '1er décembre 2026' && (v4.sources || []).length > 0, 'B4 la liste des ventes relue garde la date (prev.verseLe)', JSON.stringify({ verseLe: v4.verseLe, sources: v4.sources }));
  const longue = 'x'.repeat(60);
  const posts5 = await S.p.demande(URL_TL(VC.ART2), frise({ paiement: 'done', date: longue })); await attendre(80);
  const t5 = posts5.find((y) => y.kind === 'vctimeline');
  dit(t5 && t5.verseLe.length === 40, 'B5 un texte trop long est borné à 40 caractères', String(t5 && t5.verseLe && t5.verseLe.length));
}

(async () => {
  console.log(`#1601 dans le train 5.502.0 — ${RACINE === ICI ? 'cet arbre' : RACINE}`);
  // `AbortSignal.timeout` tient une minuterie qui ne garde pas Node en vie : le banc s'en charge pendant qu'il joue.
  const vivant = setInterval(() => {}, 1000);
  for (const p of [partieA, partieB, partieC]) { try { await p(); } catch (e) { dit(false, `${p.name} a levé`, e && e.stack); } }
  clearInterval(vivant);
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
