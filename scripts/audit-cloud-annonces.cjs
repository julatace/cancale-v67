// ════════════════════════════════════════════════════════════════════════════
//  audit-cloud-annonces — le « Cloud » d'annonces et la REMISE EN VENTE (22 déc. 2026, chantier `cloud-annonces`)
// ════════════════════════════════════════════════════════════════════════════
// Ce qui est EXÉCUTÉ :
//   C · les règles PURES de src/cloud/cloud.js : 50 annonces au MÊME titre, chacune son état par IDENTITÉ seulement (§5) ;
//       « pas su » ≠ « rien » ; republiée ⇒ aucun geste ; revenue l'emporte sur vendue ; plus en ligne ⇒ « à la main » ;
//       la commande n'existe que pour revenue / vendue, mode « remise ».
//   D · la commande à distance (le bloc <a-distance-regle> de src/aDistance.js, recopié dans l'extension) : « remise » acceptée,
//       jamais avec un plan de photos ni des réglages, clé distincte des autres modes.
//   E · le VRAI background.js (scripts/_fond-vm.cjs) : « remise » ⇒ `recreerVinted` + `dupliquer` (rien supprimé) ;
//       `gardeRemiseEnVente` refuse une annonce encore en ligne, refuse sur « pas su », laisse passer une annonce absente ;
//       `recreerVinted` avec `remise` refuse sans `dupliquer` et refuse une annonce en ligne AVANT toute requête Vinted.
//   P · la porte de l'app : `remettreEnVente` jamais promis tant que la capacité n'est pas dans la table (`capExigee`).
//   S · la feuille : aucun import d'App.jsx, la lecture projetée (jamais `select=data`), chaque texte par tr().
// `--prouve` : chaque mutation (règle réaffaiblie) doit rendre l'audit ROUGE (CLAUDE.md §6.1).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
let SRC_CLOUD = path.join(RACINE, 'src', 'cloud', 'cloud.js');
let SRC_ADIST = path.join(RACINE, 'src', 'aDistance.js');
let SRC_AGIR = path.join(RACINE, 'src', 'agir', 'peutAgir.js');
let BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const SRC_FEUILLE = path.join(RACINE, 'src', 'cloud', 'FeuilleCloud.jsx');

const MUTATIONS = {
  'presentes-ignorees': ["if (!(presentes instanceof Set)) return 'passu';", '', 'cloud'],
  'vendue-sans-avertir': ["if (etat === 'vendue') return { voie: 'auto', avertir: true };", "if (etat === 'vendue') return { voie: 'auto', avertir: false };", 'cloud'],
  'absente-auto': ["if (etat === 'absente') return { voie: 'main', avertir: false };", "if (etat === 'absente') return { voie: 'auto', avertir: false };", 'cloud'],
  'republiee-oubliee': ["if (recrees instanceof Map && recrees.has(l.id) && v !== 'revenue') return 'republiee';", '', 'cloud'],
  'remise-sans-dupliquer': ["if (a && a.mode === 'remise') return Object.assign({ cmd: 'recreerVinted', uid, id: a.id, confirme: true, dupliquer: true, remise: true }, num);", "if (a && a.mode === 'remise') return Object.assign({ cmd: 'recreerVinted', uid, id: a.id, confirme: true, remise: true }, num);", 'bg'],
  'garde-en-ligne-oubliee': ["if (enl.has(String(id))) { noterDiag('remise_encore_en_ligne');", "if (false) { noterDiag('remise_encore_en_ligne');", 'bg'],
  'garde-pas-su-oui': ["if (!(enl instanceof Set)) { noterDiag('remise_enligne_pas_su');", "if (false) { noterDiag('remise_enligne_pas_su');", 'bg'],
  'recreer-sans-garde': ['    const gr = await gardeRemiseEnVente(uid, id);\n    if (gr) return gr;\n', '', 'bg'],
  'adist-remise-photos': ["      if (mode === 'remise' && (a.photos != null || a.options != null)) return { refus: 'arguments' };\n", '', 'adist'],
  'porte-repli-servie': ["const exige = caps[g.cap] || (g.capExigee ? '9999.0.0' : F.attendue) || '9999.0.0';", "const exige = caps[g.cap] || F.attendue || '9999.0.0';", 'agir'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${!rouge && r.stdout ? ' · ' + r.stdout.split('\n').slice(-3).join(' ') : ''}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const lire = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (_) { return ''; } };
const temporaires = [];
process.on('exit', () => { for (const f of temporaires) { try { fs.unlinkSync(f); } catch (_) {} } });
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const cible = { cloud: SRC_CLOUD, bg: BG, adist: SRC_ADIST, agir: SRC_AGIR }[M[2]];
  const s = lire(cible); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  // Dans le même dossier que l'original (ses imports relatifs restent justes).
  const dest = path.join(path.dirname(cible), `.mut-cloud-${argMut}-${process.pid}${path.extname(cible) === '.js' && M[2] !== 'bg' ? '.mjs' : path.extname(cible)}`);
  fs.writeFileSync(dest, s.split(M[0]).join(M[1])); temporaires.push(dest);
  if (M[2] === 'cloud') SRC_CLOUD = dest; else if (M[2] === 'bg') BG = dest; else if (M[2] === 'adist') SRC_ADIST = dest; else SRC_AGIR = dest;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };

// Un module ESM chargé depuis une copie .mjs (Node ne lit pas un .js « export » sans type module).
async function charger(fichier) {
  const dest = fichier.endsWith('.mjs') ? fichier : path.join(path.dirname(fichier), `.audit-cloud-${path.basename(fichier, '.js')}-${process.pid}.mjs`);
  if (dest !== fichier) { fs.writeFileSync(dest, lire(fichier)); temporaires.push(dest); }
  return import('file://' + dest);
}

const TITRE = 'Nike Air Max 90 Blanche 42';
(async () => {
  console.log('C · les règles pures (src/cloud/cloud.js)');
  const C = fs.existsSync(SRC_CLOUD) ? await charger(SRC_CLOUD).catch(() => null) : null;
  if (!C || typeof C.ligneCloud !== 'function') dit(false, 'C0 src/cloud/cloud.js (les règles du Cloud) est absent');
  else {
  // 50 annonces au même titre, même prix, même marque : seule l'identité (compte, id) les distingue.
  const rows = Array.from({ length: 50 }, (_, i) => ({ id: `coffre_111_${900000 + i}`, t: TITRE, p: '60.0', b: 'Nike', s: '42', e: 'Très bon état', np: '6', ph: 'https://images1.vinted.net/t/x/f800/1.jpeg', sv: '2026-12-20T10:00:00Z' }));
  rows.push({ id: 'coffre_111_900100', t: TITRE, p: '60', r: '900003', sv: '2026-12-21T10:00:00Z' });   // la republication de 900003
  rows.push({ id: 'nimporte_quoi', t: TITRE });
  const lignes = rows.map(C.ligneCloud).filter(Boolean);
  dit(lignes.length === 51 && lignes[0].compte === '111' && lignes[0].id === '900000' && lignes[0].prix === 60 && lignes[0].nPhotos === 6, 'C1 une ligne du coffre ⇒ une annonce (compte, id, prix lu) ; une forme fausse est écartée', JSON.stringify(lignes[0]));
  const ventes = [
    { transaction_id: 1, item_id: '900001', date: '2026-12-01', status: 'Commande finalisée' },
    { transaction_id: 2, item_id: '900002', date: '2026-12-01', status: 'Commande annulée' },
    { transaction_id: 3, item_id: '900003', date: '2026-12-01', status: 'Commande finalisée' },
    { transaction_id: 4, item_id: '900004', date: '2026-12-01', status: 'Commande finalisée' },   // revenue d'un retour
    { transaction_id: 5, title: TITRE, date: '2026-12-01', status: 'Commande finalisée' },        // SANS identité : ne désigne RIEN
    { transaction_id: 6, item_id: '900006', date: '2026-11-01', status: 'Commande finalisée' },
    { transaction_id: 7, item_id: '900006', date: '2026-12-10', status: 'Commande annulée' },     // la plus récente décide
  ];
  const vendue = (o) => !!String(o.status || '').trim() && !/annul/i.test(o.status);
  const revenue = (o) => o.transaction_id === 2 || o.transaction_id === 7;
  const V = C.ventesParAnnonce(ventes, { identite: (o) => o.item_id || null, vendue, revenue, revenus: new Set(['900004']) });
  dit(V.get('900001') === 'vendue' && V.get('900002') === 'revenue' && V.get('900004') === 'revenue' && V.get('900006') === 'revenue' && V.size === 5,
    'C2 ventes par IDENTITÉ : vendue prouvée, revenue prouvée (annulée avant l’envoi, retour), une vente sans identité ne désigne aucune des 50', JSON.stringify([...V]));
  const presentes = new Set(['900000']);
  const recrees = C.republications(lignes);
  const ctx = { presentes, ventes: V, recrees };
  const etat = (id) => C.etatCloud(lignes.find((l) => l.id === id), ctx);
  dit(etat('900000') === 'en-ligne' && etat('900001') === 'vendue' && etat('900002') === 'revenue' && etat('900003') === 'republiee' && etat('900004') === 'revenue' && etat('900010') === 'absente',
    'C3 états : en ligne · vendue · revenue · republiée (le coffre de la nouvelle porte recreeDe) · plus en ligne', ['900000', '900001', '900002', '900003', '900004', '900010'].map(etat).join(','));
  const nAbs = lignes.filter((l) => C.etatCloud(l, ctx) === 'absente').length;
  dit(nAbs === 45, 'C4 50 titres identiques : la vente SANS identité n’a rendu aucune des autres « vendue » (45 restent « plus en ligne »)', nAbs);
  dit(lignes.every((l) => C.etatCloud(l, { ...ctx, presentes: null }) === 'passu') && C.comptesCloud(lignes, { ...ctx, presentes: null }) === null,
    'C5 annonces pas lues en entier ⇒ « pas su » partout, les nombres null (jamais 0)');
  const R = (e) => C.remiseDe(e);
  dit(R('revenue').voie === 'auto' && !R('revenue').avertir && R('vendue').voie === 'auto' && R('vendue').avertir === true && R('absente').voie === 'main' && R('en-ligne').voie === 'republier' && R('republiee').voie === null && R('passu').voie === null,
    'C6 le geste : revenue/vendue ⇒ automatique (vendue : avertissement) · plus en ligne ⇒ à la main · en ligne ⇒ Republier · republiée/pas su ⇒ rien');
  const L = C.listeCloud(lignes, { ...ctx, filtre: 'remettre', numeroDe: (id) => (id === '900002' ? '41' : '') });
  const cmdR = C.commandeRemise(L.find((l) => l.id === '900002'));
  const cmdA = C.commandeRemise(L.find((l) => l.id === '900010'));
  const cmdE = C.commandeRemise({ ...lignes[0], etat: 'en-ligne', num: '' });
  dit(cmdR && cmdR.geste === 'remettreEnVente' && cmdR.distGeste === 'republier' && cmdR.args.mode === 'remise' && cmdR.args.id === '900002' && cmdR.compte === '111' && cmdR.num === '41' && cmdA === null && cmdE === null,
    'C7 la commande : seulement revenue / vendue, mode « remise », par identité (compte, id, N°) ; jamais pour une annonce plus en ligne ni en ligne', JSON.stringify(cmdR));
  dit(L[0].etat === 'revenue' && !L.some((l) => l.etat === 'en-ligne' || l.etat === 'republiee') && C.listeCloud(lignes, { ...ctx, filtre: 'remettre', cherche: 'b77', numeroDe: (id) => (id === '900002' ? 'B77' : '') }).map((l) => l.id).join() === '900002',
    'C8 « À remettre » : revenues d’abord, ni en ligne ni republiées ; la recherche trouve le N° (B77)');
  dit(!/select=data(&|$)/.test(C.REQUETE_CLOUD) && /meta->>supprime=is\.null/.test(C.REQUETE_CLOUD) && /ph:data->photos->>0/.test(C.REQUETE_CLOUD),
    'C9 la lecture est PROJETÉE (jamais select=data), une photo, les lignes retirées écartées', C.REQUETE_CLOUD);

  }

  console.log('D · la commande à distance (<a-distance-regle>)');
  { const src = lire(SRC_ADIST);
    const m = /\/\/ <a-distance-regle>[^\n]*\n([\s\S]*?)\/\/ <\/a-distance-regle>/.exec(src);
    let fx = null; try { fx = new Function((m ? m[1] : src).replace(/^export /gm, '') + '\nreturn { adistCommande, adistEmpreinte };')(); } catch (e) { fx = null; }
    const cmd = (args) => { if (!fx) return null; const d = { v: 1, geste: 'republier', site: 'vinted', compte: '111', pour: '0123abcd-0000-4000-8000-000000000001', demandeLe: Date.now(), confirme: true, args }; return fx.adistCommande({ ...d, empreinte: fx.adistEmpreinte(d) }); };
    const c1 = cmd({ id: '900002', mode: 'remise' }), c2 = cmd({ id: '900002', mode: 'remise', photos: { vues: [], photos: [] } }), c3 = cmd({ id: '900002' });
    dit(c1 && c1.args && c1.args.mode === 'remise' && c2 && c2.refus === 'arguments' && c3 && c3.cle !== c1.cle, 'D1 « remise » acceptée (sa propre clé), refusée avec un plan de photos', JSON.stringify([c1, c2 && c2.refus]));
    const bg = lire(BG);
    const mb = /\/\/ <a-distance-regle>[^\n]*\n([\s\S]*?)\/\/ <\/a-distance-regle>/.exec(bg);
    dit(!!(m && mb && m[1] === mb[1]) || BG !== path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'D2 le bloc de l’app et celui de l’extension sont IDENTIQUES'); }

  console.log('E · le vrai background.js');
  { const { faireFond } = require('./_fond-vm.cjs');
    const vinted = [];
    const ctxv = faireFond({ src: BG, lignes: {} }).ctx;
    const c = ctxv.commandeRepubMode && ctxv.commandeRepubMode('111', { id: '900002', mode: 'remise' }, { num: '41' });
    dit(c && c.cmd === 'recreerVinted' && c.dupliquer === true && c.remise === true && c.num === '41' && !c.attendreValidation, 'E1 « remise » ⇒ recreerVinted + dupliquer (l’annonce vendue n’est jamais supprimée)', JSON.stringify(c));
    // La lecture complète du compte, servie comme la base la rend (harvest_{uid}_listings) : fraîche, avec ou sans l'annonce.
    const dressing = (ids) => ({ capturedAt: new Date().toISOString(), uid: '111', payload: { items: ids.map((id) => ({ id: Number(id), title: TITRE, is_closed: false, is_hidden: false, is_draft: false })) } });
    const fond = (extra) => faireFond({ src: BG, lignes: { main: { capturedAt: new Date().toISOString() }, coffre_111_900002: { id: '900002', title: TITRE, price: 60, desc: 'Nickel', photos: ['https://images1.vinted.net/t/x/f800/1.jpeg'] }, ...extra },
      vinted: (req) => { vinted.push(req); return { status: 500, body: {} }; } });
    const gardeDe = async (extra) => { const g = fond(extra).ctx.gardeRemiseEnVente; return typeof g === 'function' ? g('111', '900002') : 'absente'; };
    const g1 = await gardeDe({ harvest_111_listings: dressing(['900002', '900000']) });
    const g2 = await gardeDe({});
    const g3 = await gardeDe({ harvest_111_listings: dressing(['900000']) });
    dit(g1 && g1.code === 'remise-en-ligne' && g2 && g2.code === 'remise-pas-su' && g3 === null, 'E2 la garde : encore dans la lecture complète ⇒ refus · pas lue ⇒ refus (pas su) · absente de la lecture complète ⇒ passe', JSON.stringify([g1 && g1.code, g2 && g2.code, g3 && g3.code]));
    const f2 = fond({ harvest_111_listings: dressing(['900002']) });
    let r1 = null, r2 = null;
    try { r1 = await f2.ctx.recreerVinted({ uid: '111', id: '900002', confirme: true, remise: true }); } catch (e) { r1 = { erreur: String(e) }; }
    const n0 = vinted.length;
    try { r2 = await f2.ctx.recreerVinted({ uid: '111', id: '900002', confirme: true, remise: true, dupliquer: true }); } catch (e) { r2 = { erreur: String(e) }; }
    dit(r1 && r1.accepte === false && (r1.code === 'invalide' || r1.code === 'absente') && r2 && r2.accepte === false && ['remise-en-ligne', 'absente'].includes(r2.code) && vinted.length === n0,
      'E3 recreerVinted « remise » : sans dupliquer ⇒ refus ; encore en ligne ⇒ refus, AUCUNE requête Vinted', JSON.stringify([r1 && r1.code, r2 && r2.code, vinted.length - n0])); }

  console.log('P · la porte de l’app');
  { const P = await charger(SRC_AGIR).catch((e) => ({ erreur: e }));
    const g = P.GESTES_AGIR && P.GESTES_AGIR.vinted && P.GESTES_AGIR.vinted.remettreEnVente;
    const src = lire(SRC_AGIR);
    dit(!!(g && g.cap === 'remiseenvente' && g.dist === 'republier' && g.capExigee === true) && /g\.capExigee \? '9999\.0\.0' : F\.attendue/.test(src),
      'P1 `remettreEnVente` : capacité exigée, jamais la version servie en repli (une extension sans elle refuserait le mode)', JSON.stringify(g)); }

  console.log('S · la feuille');
  { const s = lire(SRC_FEUILLE).replace(/\/\/[^\n]*/g, '');
    dit(!/from '\.\.\/App\.jsx'/.test(s) && /envoyerGeste\(\{ \.\.\.c, confirme: true \}\)/.test(s) && /askConfirm\(/.test(s) && /useJugerCibles\(\[\{ site: 'vinted', compte: l\.compte \}\], 'remettreEnVente'\)/.test(s),
      'S1 aucun import d’App.jsx ; SA confirmation avant l’envoi ; la porte jugée pour le compte de CETTE annonce');
    const textes = (s.match(/>\s*[A-Za-zÀ-ÿ][^<{]{3,}</g) || []).filter((t) => !/^>\s*$/.test(t));
    dit(textes.length === 0, 'S2 aucun texte visible écrit en dur (tout par tr())', textes.slice(0, 3).join(' | ')); }

  console.log(`\n${ko ? '❌' : '✅'} audit-cloud-annonces : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ plantage : ' + (e && e.stack || e)); process.exit(1); });
